"""Track direct legacy dependencies outside the site package during migration."""
import ast
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "signal_bot"

# Shrink the inventory as reviewed website API ports replace each dependency.
TRANSITIONAL = {
    "auth": {
        "handlers/admin_features", "handlers/admin_members", "handlers/operations",
        "handlers/signal_submission", "handlers/vip_views", "jobs/registration",
        "jobs/scheduled", "services/announce", "services/bot_policy",
    },
    "vip": {
        "main", "formatters/texts", "handlers/vip_admin", "handlers/vip_commands",
        "handlers/vip_views", "jobs/scheduled", "services/vip_group",
    },
    "feature_controls": {
        "handlers/admin_features", "handlers/common", "handlers/notifications",
        "handlers/signal_submission", "handlers/text_router", "handlers/vip_access",
        "keyboards/keyboards",
    },
}
COMPATIBILITY = {"auth": {"handlers/vip"}, "vip": {"handlers/vip"}}


def imports(tree):
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            yield from (item.name for item in node.names)
        elif isinstance(node, ast.ImportFrom):
            for item in node.names:
                yield f"{node.module}.{item.name}"


def main():
    actual = {name: set() for name in TRANSITIONAL}
    for path in [ROOT / "main.py", *PACKAGE.rglob("*.py")]:
        if PACKAGE / "site" in path.parents:
            continue
        caller = "main" if path.parent == ROOT else path.relative_to(PACKAGE).with_suffix("").as_posix()
        for module in imports(ast.parse(path.read_text(encoding="utf-8"))):
            if module.startswith("signal_bot.site."):
                adapter = module.split(".")[2]
                if adapter in actual:
                    actual[adapter].add(caller)
    for name, callers in actual.items():
        expected = TRANSITIONAL[name] | COMPATIBILITY.get(name, set())
        assert callers == expected, (name, "new", callers - expected, "removed", expected - callers)
    print("PASS: direct bot imports of transitional site adapters match the migration inventory")


if __name__ == "__main__":
    main()
