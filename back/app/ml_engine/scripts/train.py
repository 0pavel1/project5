import os, sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))  # makes 'import skeleton_ml' work reliably on Windows

import argparse
from sklearn.metrics import accuracy_score, classification_report

from skeleton_ml.dataset import load_ntu_folder
from skeleton_ml.recognizer import SkeletonActionRecognizer


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data_dir", required=True)
    ap.add_argument("--protocol", default="cs", choices=["cs", "cv"])
    ap.add_argument("--limit", type=int, default=None)
    ap.add_argument("--out", default="rf_ntu60_2d.joblib")
    args = ap.parse_args()

    X_train, y_train, X_test, y_test, _, _ = load_ntu_folder(
        args.data_dir, protocol=args.protocol, limit=args.limit
    )

    rec = SkeletonActionRecognizer(
        num_classes=60,
        rf_params={
            "n_estimators": 200,        # was 600
            "max_depth": 18,            # was None (unbounded)
            "min_samples_leaf": 5,      # was 1 (very large trees)
            "max_features": "sqrt",     # stabilizes + reduces tree size
            "n_jobs": -1,
            "random_state": 42,
            "class_weight": "balanced_subsample",
        },
    )

    rec.fit(X_train, y_train)

    pred = rec.predict_from_features(X_test)
    print("Accuracy:", accuracy_score(y_test, pred))
    print(classification_report(y_test, pred, digits=4))

    rec.save(args.out)
    print("Saved:", args.out)


if __name__ == "__main__":
    main()