import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from signal_bot.services.market_quotes import format_snapshot


class Quotes(unittest.TestCase):
    def test_only_recent_numeric_quotes(self):
        feed = dict(at=1000000, stale=False, prices=dict(BTC=10, ETH=20, SOL=30))
        self.assertIn("SOL  $30.00", format_snapshot(feed, 1000))
        self.assertEqual("", format_snapshot(feed, 1300))
        self.assertEqual("", format_snapshot(dict(feed, stale=True), 1000))
        feed["prices"]["ETH"] = "<a>"
        self.assertEqual("", format_snapshot(feed, 1000))


if __name__ == "__main__":
    unittest.main()
