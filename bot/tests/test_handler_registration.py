#!/usr/bin/env python3
"""Keep Telegram callback registrations specific-first with one final fallback."""
from __future__ import annotations

import ast
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _dotted_name(node):
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        return f"{_dotted_name(node.value)}.{node.attr}"
    return ""


def _registration_calls():
    source = (ROOT / "signal_bot" / "handlers" / "registration.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    function = next(
        node for node in tree.body
        if isinstance(node, ast.FunctionDef) and node.name == "register_handlers"
    )
    callback_calls = []
    command_calls = []
    message_calls = []
    for node in ast.walk(function):
        if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Attribute):
            continue
        if _dotted_name(node.func) != "app.add_handler" or not node.args:
            continue
        handler = node.args[0]
        if not isinstance(handler, ast.Call):
            continue
        handler_type = _dotted_name(handler.func)
        if handler_type == "CallbackQueryHandler":
            callback = _dotted_name(handler.args[0]) if handler.args else ""
            callback_calls.append((node.lineno, callback))
        elif handler_type == "CommandHandler":
            command = handler.args[0]
            callback = _dotted_name(handler.args[1]) if len(handler.args) > 1 else ""
            if isinstance(command, ast.Constant):
                command_calls.append((node.lineno, command.value, callback))
            elif isinstance(command, (ast.List, ast.Tuple)):
                command_calls.append((node.lineno, tuple(
                    item.value for item in command.elts if isinstance(item, ast.Constant)
                ), callback))
        elif handler_type == "MessageHandler":
            callback = _dotted_name(handler.args[1]) if len(handler.args) > 1 else ""
            message_calls.append((node.lineno, callback, ast.unparse(handler.args[0])))
    callback_calls.sort(key=lambda entry: entry[0])
    return callback_calls, command_calls, message_calls


def main():
    callbacks, commands, messages = _registration_calls()
    fallback = [
        index for index, (_, callback) in enumerate(callbacks)
        if callback == "common.unhandled_callback"
    ]
    assert len(fallback) == 1, "exactly one unhandled-callback fallback must be registered"
    assert fallback[0] == len(callbacks) - 1, "fallback must remain after all specific callbacks"

    expected_callbacks = {
        "signal_submission.direction_callback",
        "common.common_callback",
        "profile.profile_callback",
        "signals.signals_callback",
        "admin.admin_callback",
        "notifications.notifications_callback",
    }
    callback_names = {callback for _, callback in callbacks}
    assert expected_callbacks <= callback_names, "a specific callback registration is missing"

    for name in expected_callbacks:
        position = next(i for i, (_, callback) in enumerate(callbacks) if callback == name)
        assert position < fallback[0], f"{name} must precede the fallback"

    expected_vip_commands = {
        ("vip_grant", "vip_commands.vip_grant"),
        ("vip_extend", "vip_commands.vip_extend"),
        ("vip_revoke", "vip_commands.vip_revoke"),
        ("vip_list", "vip_commands.vip_list"),
        ("vip_invite", "vip_commands.vip_invite"),
    }
    actual_vip_commands = {(command, callback) for _, command, callback in commands}
    assert expected_vip_commands <= actual_vip_commands

    assert ("notifyctl", "notifications.notifyctl_command") in actual_vip_commands

    assert any(
        callback == "text_handler" and "filters.ChatType.PRIVATE" in filter_expr
        for _, callback, filter_expr in messages
    ), "conversation text routing must remain private-chat only"
    print("PASS: Telegram registration preserves specific-first callback routing and guarded entrypoints")


if __name__ == "__main__":
    main()
