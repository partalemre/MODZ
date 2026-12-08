#!/bin/zsh
# shoot.sh <title-part> <seconds> <out.mp4>: record one Claude window while the owner is away.
# Raises the window (no clicks, no keys), pauses any Blender render so the app keeps its frame rate, records, resumes.
set -u
idle=$(ioreg -c IOHIDSystem | awk '/HIDIdleTime/ {print int($NF/1000000000); exit}')
[ "${idle:-0}" -ge "${IDLE_MIN:-90}" ] || { echo "owner active ($idle s): not recording"; exit 3; }
osascript -e "tell application \"System Events\" to tell process \"Claude\" to perform action \"AXRaise\" of (first window whose name contains \"$1\")" >/dev/null
pids=($(pgrep -x Blender))
[ ${#pids} -gt 0 ] && kill -STOP $pids
trap '[ ${#pids} -gt 0 ] && kill -CONT $pids' EXIT
~/Projects/MODZ-film/bin/record "$1" "$2" "$3"
