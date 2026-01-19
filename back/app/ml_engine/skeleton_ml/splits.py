from typing import Callable

def is_test_cross_view(camera_id: int) -> bool:
    return camera_id == 1

def is_test_cross_subject(performer_id: int) -> bool:
    # Placeholder. Replace with official NTU60 CS split if needed.
    return performer_id % 2 == 0

def get_protocol_fn(protocol: str) -> Callable[[int, int], bool]:
    protocol = protocol.lower().strip()
    if protocol == "cs":
        return lambda performer_id, camera_id: is_test_cross_subject(performer_id)
    if protocol == "cv":
        return lambda performer_id, camera_id: is_test_cross_view(camera_id)
    raise ValueError("protocol must be 'cs' or 'cv'")
