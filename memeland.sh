#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "${1:-}" in
  update) exec python3 -B ops/update_job.py ;;
  resume) exec ./update.sh --resume ;;
  doctor) exec ./update.sh --check ;;
  start)
    state="$HOME/.local/share/memeland-tmux"
    if [ ! -f "$state/pending" ] && { [ ! -f "$state/current" ] || [ ! -f "$(cat "$state/current")/ops/runner.py" ]; }; then
      exec ./update.sh --tmux
    fi
    exec ./update.sh --resume ;;
  attach) exec tmux attach-session -t '=meme' ;;
  status|logs|backup|export|rollback|restart|stop|autostart)
    exec python3 -B ops/session_control.py "$@" ;;
  *) echo "Usage: ./memeland.sh start|stop|restart [web|bot]|update|resume|status|logs [web|bot]|attach|backup|export|doctor|rollback|autostart on|off"
     exit 2 ;;
esac
