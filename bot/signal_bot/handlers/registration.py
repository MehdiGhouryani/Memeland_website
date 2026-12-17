"""Telegram handler registration. Keep specific callbacks before fallback."""
from telegram.ext import ChatJoinRequestHandler, CommandHandler, CallbackQueryHandler, MessageHandler, ChatMemberHandler, filters
from signal_bot.handlers import common, profile, signals, signal_submission, admin, notifications, vip_commands, vip_admin, operations
from signal_bot.handlers.research import research_command, market_command, account_command
from signal_bot.handlers.text_router import text_handler
from signal_bot.services import vip_group, website_sync


def register_handlers(app):
    # ── هندلرهای دستورات (Commands) ──────────────────────
    app.add_handler(CommandHandler("start", common.start))
    app.add_handler(CommandHandler("help", common.cmd_help))
    app.add_handler(CommandHandler("research", research_command))
    app.add_handler(CommandHandler("market", market_command))
    if website_sync.enabled():
        app.add_handler(CommandHandler("calls", website_sync.calls_command))
        app.add_handler(CommandHandler("vip_repair", vip_commands.vip_repair))
        app.add_handler(CommandHandler("vip_diff", vip_commands.vip_diff))
        app.add_handler(CommandHandler("vip_bind", vip_group.bind_group))
        app.add_handler(CommandHandler("call_draft", signal_submission.call_draft))
        app.add_handler(CommandHandler("call_event", signal_submission.call_event))
        app.add_handler(ChatJoinRequestHandler(vip_group.handle_join_request))
    app.add_handler(CommandHandler("account", account_command))
    app.add_handler(CommandHandler("fastcall", signal_submission.cmd_fastcall))
    app.add_handler(CommandHandler("fullsignal", signal_submission.cmd_fullsignal))
    app.add_handler(CommandHandler(["logs", "syslog"], operations.handle_logs_command))
    app.add_handler(CommandHandler("diag", operations.handle_diag_command))
    app.add_handler(CommandHandler("website_status", operations.handle_website_status))
    app.add_handler(CommandHandler("vip_check", operations.handle_vip_check))
    app.add_handler(CommandHandler("sync_all", operations.handle_sync_all_command))
    app.add_handler(CommandHandler("wipe_sessions", operations.handle_wipe_sessions_command))
    app.add_handler(CommandHandler("vip_grant", vip_commands.vip_grant))
    app.add_handler(CommandHandler("vip_extend", vip_commands.vip_extend))
    app.add_handler(CommandHandler("vip_revoke", vip_commands.vip_revoke))
    app.add_handler(CommandHandler("vip_list", vip_commands.vip_list))
    app.add_handler(CommandHandler("vip_invite", vip_commands.vip_invite))
    app.add_handler(
        ChatMemberHandler(
            vip_group.handle_chat_member_update,
            ChatMemberHandler.CHAT_MEMBER,
        )
    )

    # ── هندلرهای کال‌بک (Callbacks) ──────────────────────
    app.add_handler(CallbackQueryHandler(signal_submission.direction_callback, pattern="^dir_"))
    app.add_handler(
        CallbackQueryHandler(
            common.common_callback, pattern="^(back_main|cancel|menu_caller_hub|menu_support)$"
        )
    )
    app.add_handler(
        CallbackQueryHandler(
            profile.profile_callback,
            pattern="^(menu_stats|menu_profile|menu_profile_details)$",
        )
    )
    app.add_handler(
        CallbackQueryHandler(
            signals.signals_callback,
            pattern=(
                "^(menu_mysignals|mysig_open|mysig_approved|mysig_rejected|"
                "menu_signal|sigtype_full|sigtype_fast|ch_.*|risk_.*|"
                "menu_activesignals|signal_cancel_.*|fastcall_skipdir_.*|"
                "menu_myresults|myresult_.*|selfresult_.*)$"
            ),
        )
    )
    app.add_handler(
        CallbackQueryHandler(
            admin.admin_callback,
            pattern=(
                "^(menu_admin|adm_.*|approve_.*|reject_.*|"
                "setresult_.*|fixresult_.*|block_.*|unblock_.*|"
                "vip_add_.*|vip_remove_.*)$"
            ),
        )
    )
    # 🔔 اعلان‌ها (فاز A): دکمه‌ها باید *قبل* از catch-all ثبت شوند
    app.add_handler(CommandHandler("notifications", notifications.notifications_command))
    app.add_handler(CommandHandler("notifyctl", notifications.notifyctl_command))
    app.add_handler(CallbackQueryHandler(notifications.notifications_callback,
                                         pattern="^(menu_notifications|notif_.*)$"))
    app.add_handler(CallbackQueryHandler(common.unhandled_callback))

    # ── هندلرهای پیام و مدیا ─────────────────────────────
    app.add_handler(MessageHandler(filters.ChatType.PRIVATE & filters.TEXT & ~filters.COMMAND, text_handler))
    app.add_handler(MessageHandler(filters.PHOTO, signal_submission.photo_handler))
