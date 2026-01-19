import numpy as np
from typing import List, Tuple
from .ntu_parser import select_main_person

BONES: List[Tuple[int, int]] = [
    (0, 1), (1, 20), (20, 2), (2, 3),
    (20, 4), (4, 5), (5, 6), (6, 7),
    (20, 8), (8, 9), (9, 10), (10, 11),
    (0, 12), (12, 13), (13, 14), (14, 15),
    (0, 16), (16, 17), (17, 18), (18, 19),
    (7, 21), (7, 22), (11, 23), (11, 24),
]

def normalize_skeleton(frames: np.ndarray, root_joint: int = 0, scale_joint: int = 20) -> np.ndarray:
    """
    frames: [T, P, J, 2] or [T, J, 2]
    returns: [T, J, 2] (centered + scaled)
    """
    if frames.ndim == 4:
        x = select_main_person(frames).astype(np.float32)
    else:
        x = frames.astype(np.float32)

    root = x[:, root_joint:root_joint+1, :]
    x = x - root

    ref = x[:, scale_joint, :]
    scale = np.linalg.norm(ref, axis=1)
    scale = np.where(scale < 1e-6, 1.0, scale)
    x = x / scale[:, None, None]
    return x

def temporal_stats(arr: np.ndarray) -> np.ndarray:
    if arr.shape[0] < 2:
        vel = np.zeros((1, arr.shape[1]), dtype=np.float32)
    else:
        vel = np.diff(arr, axis=0)

    feats = [
        arr.mean(axis=0),
        arr.std(axis=0),
        arr.min(axis=0),
        arr.max(axis=0),
        np.abs(vel).mean(axis=0),
        np.abs(vel).std(axis=0),
    ]
    return np.concatenate(feats, axis=0).astype(np.float32)

def extract_features(frames: np.ndarray) -> np.ndarray:
    x = normalize_skeleton(frames)  # [T,J,2]
    T, J, C = x.shape  # C=2

    joint_flat = x.reshape(T, J * C)  # [T,50]
    f_joints = temporal_stats(joint_flat)

    bone_vecs = []
    bone_lens = []
    for a, b in BONES:
        v = x[:, b, :] - x[:, a, :]      # [T,2]
        bone_vecs.append(v)
        bone_lens.append(np.linalg.norm(v, axis=1, keepdims=True))  # [T,1]

    bone_vecs = np.concatenate(bone_vecs, axis=1)  # [T, 2*Nb]
    bone_lens = np.concatenate(bone_lens, axis=1)  # [T, Nb]

    f_bvecs = temporal_stats(bone_vecs)
    f_blens = temporal_stats(bone_lens)

    return np.concatenate([f_joints, f_bvecs, f_blens], axis=0).astype(np.float32)

def features_dim() -> int:
    # joints: 25*2=50 => 50*6=300
    # bone vecs: 24*2=48 => 48*6=288
    # bone lens: 24 => 24*6=144
    return 300 + 288 + 144  # 732
