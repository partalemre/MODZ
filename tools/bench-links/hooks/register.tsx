// Dev bench for the link colours (mods/skins/hooks/link-rows.tsx): one numbered line per element whose look in the
// desktop app no test can see, drawn above any reply of Claude's that says "bench-links", where the reply's own links
// are drawn (a BesidePrompt float draws only Box, Text and Client). Load it, ask Claude to say "bench-links", read
// each line off the window, then unload it.
import type { Register } from 'claude-code'

const PR = 'https://github.com/anthropics/claude-code/pull/1'
const FILE = 'file:///etc/hosts'
// What a reply's links wear: Tidemark's dark shades (mods/skins/hooks/link-rows.tsx, LINK_ROLE).
const HUES = [['#e58a5f', 'file'], ['#b19cf3', 'change'], ['#7fb6e8', 'code'], ['#6fc593', 'web'], ['#e07bc0', 'claude'], ['#f2727f', 'risky']]
const LONG = 'a long sentence that has to wrap across the width of the float so the link lands in the middle of it, '

export const register: Register = on => {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const ui = $.ui.resolve(e) as Record<string, any>
    if (e.surface !== 'desktop' || !e.props.text.includes('bench-links')) return next(e)
    const { Box, Button, Link, Markdown, Text } = ui

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text>1 https Link, key: <Link href={PR}><Text color="permission" underline>purple link</Text></Link> then plain</Text>
          <Text>2 https Link, hex: <Link href={PR}><Text color="#b19cf3" underline>purple hex link</Text></Link></Text>
          <Text>3 file Link: <Link href={FILE}><Text color="claude" underline>orange hosts</Text></Link> (opens?)</Text>
          <Box flexDirection="row" flexWrap="wrap">
            <Text>4 row: before </Text>
            <Markdown text={`[hosts](<${FILE}>)`} />
            <Text> after (one line? opens?)</Text>
          </Box>
          <Box flexDirection="row">
            <Text>5 Button plain: </Text>
            <Button key="bench-5" plain onPress={() => undefined}><Text color="claude">orange button</Text></Button>
          </Box>
          <Markdown text={`6 PR in markdown, chip? ${PR}`} />
          <Text>7 {LONG}<Link href={PR}><Text color="success" underline>green link mid-wrap</Text></Link> {LONG}</Text>
          <Text>8 {HUES.flatMap(([key, kind]) => [<Link key={kind} href={PR}><Text color={key} underline>{kind}</Text></Link>, ' '])} <Text mono>mono code</Text></Text>
          <Markdown text={'9 html in markdown: <span style="color:#e58a5f">orange span</span> <font color="#b19cf3">purple font</font>'} />
        </Box>
        {await next(e)}
      </Box>
    )
  })
}
