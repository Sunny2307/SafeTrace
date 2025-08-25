"""
Command-line tool to run a single prompt through the full pipeline.
- Rule-based checker (always)
- ML model prediction (if a trained model file exists)

Usage examples:
  python run_prompt.py --text "Your text here"
  python run_prompt.py --file input.txt
  python run_prompt.py            # interactive mode
"""
import sys
import os
import argparse
import json

# Ensure project root is on path
project_root = os.path.dirname(os.path.abspath(__file__))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

from src.models.predict import ToxicityPredictor


def run_prediction(text: str, model_path: str | None = None) -> dict:
    predictor = ToxicityPredictor(model_path=model_path)
    result = predictor.predict_single(text)
    # Build compact printable dict
    printable = {
        "text": result["text"],
        "processed_text": result["processed_text"],
        "rule_based": result["rule_based"],
        "ml_prediction": result["ml_prediction"],
        "combined_risk": result["combined_risk"],
    }
    return printable


def read_text_from_file(path: str) -> str:
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read().strip()


def main():
    parser = argparse.ArgumentParser(description="Run a prompt through the toxicity detection pipeline")
    parser.add_argument("--text", type=str, help="Text to analyze")
    parser.add_argument("--file", type=str, help="Path to a text file to analyze")
    parser.add_argument("--model", type=str, default=None, help="Path to trained model (.pth). Optional")
    parser.add_argument("--json", action="store_true", help="Output raw JSON instead of pretty text")

    args = parser.parse_args()

    if args.text:
        text = args.text
    elif args.file:
        text = read_text_from_file(args.file)
    else:
        # Interactive mode
        print("Enter your text (press Ctrl+C to exit):\n")
        try:
            text = input("> ")
        except KeyboardInterrupt:
            print("\nAborted.")
            sys.exit(0)

    try:
        result = run_prediction(text, model_path=args.model)
    except Exception as e:
        print(f"ERROR: {e}")
        sys.exit(1)

    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return

    # Pretty print summary
    print("\n=== Prediction Result ===")
    print(f"Input: {result['text']}")
    print(f"Processed: {result['processed_text']}")

    rb = result["rule_based"]
    print("\nRule-based:")
    print(f"  Risk Level: {rb['risk_level']}")
    print(f"  Risk Score: {rb['risk_score']:.3f}")
    if rb.get("matches"):
        print(f"  Matches: {', '.join(rb['matches'])}")

    ml = result["ml_prediction"]
    print("\nML Prediction:")
    if ml["risk_level"] is None:
        print("  No trained model found. Run `python run_training.py` to train, or pass --model to use a saved model.")
    else:
        print(f"  Risk Level: {ml['risk_level']}")
        print(f"  Confidence: {ml['confidence']:.3f}")

    comb = result["combined_risk"]
    print("\nCombined:")
    print(f"  Risk Level: {comb['risk_level']}")
    print(f"  Risk Score: {comb['risk_score']:.3f}")
    print(f"  Method: {comb['method']}")


if __name__ == "__main__":
    main()