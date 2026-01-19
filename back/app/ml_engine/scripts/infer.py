import os, sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))  # makes 'import skeleton_ml' work reliably on Windows

import argparse
import json
from skeleton_ml.ntu_parser import read_skeleton_file
from skeleton_ml.recognizer import SkeletonActionRecognizer

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--skeleton_file", required=True)
    ap.add_argument("--with_proba", action="store_true")
    args = ap.parse_args()

    rec = SkeletonActionRecognizer.load(args.model)
    frames = read_skeleton_file(args.skeleton_file)

    if args.with_proba:
        pred = rec.predict_with_proba(frames)
        print(json.dumps({"label": pred.label, "confidence": pred.proba, "proba": pred.proba_by_class.tolist()}))
    else:
        label = rec.predict(frames)
        print(json.dumps({"label": label}))

if __name__ == "__main__":
    main()
