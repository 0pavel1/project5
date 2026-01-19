import os
import numpy as np
from typing import Tuple, Optional, List

from .ntu_parser import read_skeleton_file, parse_ntu_filename
from .features import extract_features
from .splits import get_protocol_fn

def load_ntu_folder(root_dir: str, protocol: str = "cs", limit: Optional[int] = None) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, List[str], List[str]]:
    files = [os.path.join(root_dir, f) for f in os.listdir(root_dir) if f.endswith(".skeleton")]
    files.sort()
    if limit is not None:
        files = files[:limit]

    is_test = get_protocol_fn(protocol)

    X_train, y_train, X_test, y_test = [], [], [], []
    train_files, test_files = [], []
    feats_dim = 0

    for path in files:
        setup, camera, performer, replication, action = parse_ntu_filename(path)
        label = action - 1

        frames = read_skeleton_file(path)
        feats = extract_features(frames)
        feats_dim = feats.shape[0]

        if is_test(performer, camera):
            X_test.append(feats); y_test.append(label); test_files.append(path)
        else:
            X_train.append(feats); y_train.append(label); train_files.append(path)

    return (
        np.vstack(X_train) if X_train else np.zeros((0, feats_dim), dtype=np.float32),
        np.array(y_train, dtype=np.int64),
        np.vstack(X_test) if X_test else np.zeros((0, feats_dim), dtype=np.float32),
        np.array(y_test, dtype=np.int64),
        train_files,
        test_files,
    )
