import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib

def train_transaction_model():
    """
    Dummy dataset generator for transaction fraud detection.
    """
    print("--- Training Transaction Model ---")
    transaction_data = pd.DataFrame([
        {"amount": 50, "is_foreign": 0, "time_diff": 120, "label": 0},
        {"amount": 5000, "is_foreign": 1, "time_diff": 2, "label": 1},
        {"amount": 120, "is_foreign": 0, "time_diff": 45, "label": 0},
        {"amount": 2500, "is_foreign": 1, "time_diff": 5, "label": 1}
    ])

    X_txn = transaction_data.drop("label", axis=1)
    y_txn = transaction_data["label"]

    clf_txn = RandomForestClassifier(random_state=42)
    clf_txn.fit(X_txn, y_txn)
    
    joblib.dump(clf_txn, "transaction_model.pkl")
    print("✅ Transaction model saved successfully to 'transaction_model.pkl'\n")

if __name__ == "__main__":
    train_transaction_model()
    print("🎉 Transaction training pipeline completed.")
