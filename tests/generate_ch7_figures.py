import matplotlib.pyplot as plt
import pandas as pd
import numpy as np

# -----------------------------
# MODEL PERFORMANCE DATA
# -----------------------------
data = {
    "Model": ["Face", "Audio", "Fusion"],
    "Accuracy": [0.7733, 0.9367, 0.9400],
    "Precision": [0.7756, 0.9372, 0.9409],
    "Recall": [0.7733, 0.9367, 0.9400],
    "MacroF1": [0.7742, 0.9368, 0.9401]
}

df = pd.DataFrame(data)

# -----------------------------
# FIGURE 1 — Model Performance
# -----------------------------
plt.figure()

df.set_index("Model").plot(kind="bar")

plt.title("Model Performance Comparison")
plt.ylabel("Score")
plt.xlabel("Model")
plt.ylim(0, 1)
plt.xticks(rotation=0)

plt.tight_layout()
plt.savefig("model_performance_comparison.png", dpi=300)

plt.close()


# -----------------------------
# FUSION CONFUSION MATRIX DATA
# -----------------------------
# rows = true labels
# columns = predicted labels

conf_matrix = np.array([
    [92, 6, 2],   # true low
    [3, 94, 3],   # true medium
    [0, 4, 96]    # true high
])

classes = ["Low", "Medium", "High"]

correct_predictions = conf_matrix.diagonal()

# -----------------------------
# FIGURE 2 — Class Performance
# -----------------------------
plt.figure()

plt.bar(classes, correct_predictions)

plt.title("Fusion Model Correct Predictions per Class")
plt.xlabel("Stress Category")
plt.ylabel("Correct Predictions")

plt.tight_layout()
plt.savefig("fusion_class_performance.png", dpi=300)

plt.close()

print("Figures generated successfully:")
print(" - model_performance_comparison.png")
print(" - fusion_class_performance.png")