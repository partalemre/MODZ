"""A stand-in for the Messages API: logs every request and answers from a script, streamed like the real one."""
import http.server
import json
import threading
import time

COMPILE_MARK = "compile a software project's request list"
USAGE_IN = 60_000  # large, so the project passes the board's 100k-token floor after a few turns


def sse(blocks, stop):
    yield 'message_start', {'type': 'message_start', 'message': {'model': 'claude-standin', 'id': f'msg_{time.time_ns()}', 'type': 'message', 'role': 'assistant',
                                                                  'content': [], 'stop_reason': None, 'stop_sequence': None,
                                                                  'usage': {'input_tokens': USAGE_IN, 'output_tokens': 1}}}
    for index, block in enumerate(blocks):
        if block['type'] == 'text':
            yield 'content_block_start', {'type': 'content_block_start', 'index': index, 'content_block': {'type': 'text', 'text': ''}}
            yield 'content_block_delta', {'type': 'content_block_delta', 'index': index, 'delta': {'type': 'text_delta', 'text': block['text']}}
        else:
            yield 'content_block_start', {'type': 'content_block_start', 'index': index, 'content_block': {**block, 'input': {}}}
            yield 'content_block_delta', {'type': 'content_block_delta', 'index': index, 'delta': {'type': 'input_json_delta', 'partial_json': json.dumps(block['input'])}}
        yield 'content_block_stop', {'type': 'content_block_stop', 'index': index}
    yield 'message_delta', {'type': 'message_delta', 'delta': {'stop_reason': stop, 'stop_sequence': None}, 'usage': {'input_tokens': USAGE_IN, 'output_tokens': 20}}
    yield 'message_stop', {'type': 'message_stop'}


def text_of(content):
    if isinstance(content, str):
        return content
    return '\n'.join(part.get('text', '') for part in content if isinstance(part, dict) and part.get('type') == 'text')


class StandIn:
    def __init__(self):
        self.log = []          # every request body
        self.compile_mode = 'ok'
        self.compile_reply = '{"requests": []}'
        self.answer = None     # fn(body) -> (blocks, stop) for main-loop requests
        self.lock = threading.Lock()
        handler = self._handler()
        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f'http://127.0.0.1:{self.server.server_address[1]}'

    def kind(self, body):
        system = json.dumps(body.get('system', ''))
        if COMPILE_MARK in system:
            return 'compile'
        return 'main' if body.get('tools') else 'side'

    def respond(self, body):
        kind = self.kind(body)
        if kind == 'compile':
            if self.compile_mode == 'error':
                return 500, None
            return 200, ([{'type': 'text', 'text': self.compile_reply}], 'end_turn')
        if kind == 'main' and self.answer:
            return 200, self.answer(body)
        return 200, ([{'type': 'text', 'text': 'tamam'}], 'end_turn')

    def _handler(self):
        outer = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_POST(self):
                size = int(self.headers.get('content-length') or 0)
                raw = self.rfile.read(size)
                try:
                    body = json.loads(raw)
                except ValueError:
                    body = {}
                if '/messages' not in self.path or 'count_tokens' in self.path:
                    self.send_response(200)
                    self.send_header('content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(b'{"input_tokens": 10}')
                    return
                with outer.lock:
                    outer.log.append({'kind': outer.kind(body), 'body': body, 'at': time.time()})
                status, answer = outer.respond(body)
                if status != 200:
                    self.send_response(status)
                    self.send_header('content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(b'{"type":"error","error":{"type":"api_error","message":"stand-in failure"}}')
                    return
                blocks, stop = answer
                if body.get('stream'):
                    self.send_response(200)
                    self.send_header('content-type', 'text/event-stream')
                    self.end_headers()
                    for event, data in sse(blocks, stop):
                        self.wfile.write(f'event: {event}\ndata: {json.dumps(data)}\n\n'.encode())
                        self.wfile.flush()
                    return
                message = {'id': 'msg_x', 'type': 'message', 'role': 'assistant', 'model': 'claude-standin', 'content': blocks,
                           'stop_reason': stop, 'stop_sequence': None, 'usage': {'input_tokens': USAGE_IN, 'output_tokens': 20}}
                self.send_response(200)
                self.send_header('content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps(message).encode())

            def do_GET(self):
                self.send_response(200)
                self.send_header('content-type', 'application/json')
                self.end_headers()
                self.wfile.write(b'{}')

        return Handler

    def of(self, kind):
        with self.lock:
            return [one for one in self.log if one['kind'] == kind]

    def close(self):
        self.server.shutdown()


def last_user_text(body):
    users = [m for m in body.get('messages', []) if m.get('role') == 'user']
    return text_of(users[-1]['content']) if users else ''


def has_tool_result(body):
    users = [m for m in body.get('messages', []) if m.get('role') == 'user']
    last = users[-1]['content'] if users else ''
    return isinstance(last, list) and any(isinstance(p, dict) and p.get('type') == 'tool_result' for p in last)
