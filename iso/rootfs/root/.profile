# Pure black terminal startup for E41 AI OS
if [ "$(tty)" = "/dev/tty1" ] && [ -z "${AI_MENU_RUNNING:-}" ]; then
  export AI_MENU_RUNNING=1
  export TERM=linux
  setterm -foreground white -background black -store 2>/dev/null || true
  clear
  /usr/local/bin/ai-mount-aimodel --quiet || true
  python3 /usr/local/bin/ai-menu.py
fi
