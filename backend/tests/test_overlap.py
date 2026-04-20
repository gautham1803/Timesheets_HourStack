import pytest
from datetime import time


def check_overlap(
    new_start: time,
    new_end: time,
    existing_start: time,
    existing_end: time,
) -> bool:
    """Check if two time windows overlap. Returns True if they do."""
    return new_start < existing_end and new_end > existing_start


class TestOverlapDetection:
    def test_no_overlap_before(self):
        """New entry ends before existing starts."""
        assert check_overlap(time(8, 0), time(9, 0), time(10, 0), time(11, 0)) == False

    def test_no_overlap_after(self):
        """New entry starts after existing ends."""
        assert check_overlap(time(12, 0), time(13, 0), time(10, 0), time(11, 0)) == False

    def test_no_overlap_adjacent(self):
        """New entry starts exactly when existing ends (touching, no overlap)."""
        assert check_overlap(time(11, 0), time(12, 0), time(10, 0), time(11, 0)) == False

    def test_overlap_partial_start(self):
        """New entry starts during existing."""
        assert check_overlap(time(10, 30), time(12, 0), time(10, 0), time(11, 0)) == True

    def test_overlap_partial_end(self):
        """New entry ends during existing."""
        assert check_overlap(time(9, 0), time(10, 30), time(10, 0), time(11, 0)) == True

    def test_overlap_contains(self):
        """New entry completely contains existing."""
        assert check_overlap(time(9, 0), time(12, 0), time(10, 0), time(11, 0)) == True

    def test_overlap_contained(self):
        """New entry is completely contained in existing."""
        assert check_overlap(time(10, 15), time(10, 45), time(10, 0), time(11, 0)) == True

    def test_overlap_exact_same(self):
        """Exact same time windows."""
        assert check_overlap(time(10, 0), time(11, 0), time(10, 0), time(11, 0)) == True

    def test_no_overlap_one_minute_gap(self):
        """One minute gap between entries."""
        assert check_overlap(time(11, 1), time(12, 0), time(10, 0), time(11, 0)) == False

    def test_overlap_one_minute(self):
        """One minute overlap."""
        assert check_overlap(time(10, 59), time(12, 0), time(10, 0), time(11, 0)) == True
