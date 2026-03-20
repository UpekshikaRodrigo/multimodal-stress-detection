const $ = (id) => document.getElementById(id);

function formatPercent(value) {
  const n = Number(value || 0);
  return `${Math.round(n * 100)}%`;
}

function clampPercent(value) {
  const n = Number(value || 0);
  return Math.max(0, Math.min(100, Math.round(n * 100)));
}

/* =========================================
   COMMON FETCH
========================================= */
async function postForm(url, formData) {
  const res = await fetch(url, {
    method: "POST",
    body: formData
  });

  const text = await res.text();

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Server returned a non-JSON response. Please check the Flask route.");
  }

  if (!res.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

async function postBytes(url, bytes, contentType = "application/octet-stream") {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: bytes
  });

  const text = await res.text();

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Server returned a non-JSON response. Please check the Flask route.");
  }

  if (!res.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

/* =========================================
   COMMON BADGE
========================================= */
function getBadgeClass(label) {
  const L = (label || "").toLowerCase();

  if (L === "low") return "low";
  if (L === "medium") return "medium";
  if (L === "high") return "high";
  if (L === "face_not_clear" || L === "audio_not_clear") return "warning";
  return "neutral";
}

/* =========================================
   COMMON TEXT HELPERS
========================================= */
function getFaceGuidance(label, conf) {
  const L = (label || "").toLowerCase();
  const c = Math.round((Number(conf || 0)) * 100);

  if (L === "low") {
    return `Low stress detected with ${c}% confidence. This suggests the facial expression appears relatively calm. Maintain healthy routines such as proper sleep, hydration, regular movement, and short breaks during work.`;
  }
  if (L === "medium") {
    return `Medium stress detected with ${c}% confidence. This may indicate a moderate level of strain or tension. A short rest, breathing exercise, stretching, or reducing workload for a while may help improve the condition.`;
  }
  if (L === "high") {
    return `High stress detected with ${c}% confidence. This suggests the face model identified stronger stress-related expression patterns. It is a good idea to pause, relax, reduce immediate pressure, and seek support if stress continues.`;
  }
  if (L === "face_not_clear") {
    return `The system could not obtain a reliable face-based prediction. Please upload a clearer frontal face image with good lighting, one visible human face, and minimal blur.`;
  }
  return `No final face prediction is available yet. Please upload a valid facial image and run the model to see the predicted stress level, confidence, and probability distribution.`;
}

function getAudioGuidance(label, conf) {
  const L = (label || "").toLowerCase();
  const c = Math.round((Number(conf || 0)) * 100);

  if (L === "low") {
    return `Low stress detected with ${c}% confidence. This suggests the speech signal appears relatively calm. Continue maintaining balanced routines, breaks, and healthy recovery habits.`;
  }
  if (L === "medium") {
    return `Medium stress detected with ${c}% confidence. This may indicate moderate vocal tension or strain. A short break, slower breathing, hydration, and reducing overload may help.`;
  }
  if (L === "high") {
    return `High stress detected with ${c}% confidence. This suggests the audio model identified stronger stress-related vocal patterns. It is a good idea to pause, relax, and seek support if the pressure remains high.`;
  }
  if (L === "audio_not_clear") {
    return `The system could not obtain a reliable audio-based prediction. Please upload a clearer speech recording with low background noise and a natural human voice sample.`;
  }
  return `No final audio prediction is available yet. Please upload a valid WAV speech file and run the model to see the predicted stress level, confidence, and probability distribution.`;
}

function getFusionGuidance(label, conf) {
  const L = (label || "").toLowerCase();
  const c = Math.round((Number(conf || 0)) * 100);

  if (L === "low") {
    return `Low stress detected with ${c}% fusion confidence. This suggests the combined facial and audio evidence appears relatively calm. Continue balanced routines and healthy daily habits.`;
  }
  if (L === "medium") {
    return `Medium stress detected with ${c}% fusion confidence. This may indicate moderate strain across the combined modalities. A short rest, hydration, stretching, and slowing down the workload may help.`;
  }
  if (L === "high") {
    return `High stress detected with ${c}% fusion confidence. This suggests both modalities contributed to a stronger stress-related signal. It is a good idea to pause, recover, and seek support if the pressure remains high.`;
  }
  return `No final fusion prediction is available yet. Please upload both a valid face image and a valid audio file, then run the multimodal model to view the result.`;
}

function getFaceBadgeText(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low Stress";
  if (L === "medium") return "Medium Stress";
  if (L === "high") return "High Stress";
  if (L === "face_not_clear") return "Face Not Clear";
  return "Waiting for prediction";
}

function getAudioBadgeText(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low Stress";
  if (L === "medium") return "Medium Stress";
  if (L === "high") return "High Stress";
  if (L === "audio_not_clear") return "Audio Not Clear";
  return "Waiting for prediction";
}

function getFusionBadgeText(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low Stress";
  if (L === "medium") return "Medium Stress";
  if (L === "high") return "High Stress";
  return "Waiting for prediction";
}

function getFaceResultTitle(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low stress predicted";
  if (L === "medium") return "Medium stress predicted";
  if (L === "high") return "High stress predicted";
  if (L === "face_not_clear") return "Reliable face not detected";
  return "No prediction yet";
}

function getAudioResultTitle(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low stress predicted";
  if (L === "medium") return "Medium stress predicted";
  if (L === "high") return "High stress predicted";
  if (L === "audio_not_clear") return "Reliable audio not detected";
  return "No prediction yet";
}

function getFusionResultTitle(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low stress predicted";
  if (L === "medium") return "Medium stress predicted";
  if (L === "high") return "High stress predicted";
  return "No prediction yet";
}

function getFaceResultText(label, conf) {
  const L = (label || "").toLowerCase();
  const c = Math.round((Number(conf || 0)) * 100);

  if (L === "low") return `The uploaded facial image was classified as low stress with ${c}% confidence.`;
  if (L === "medium") return `The uploaded facial image was classified as medium stress with ${c}% confidence.`;
  if (L === "high") return `The uploaded facial image was classified as high stress with ${c}% confidence.`;
  if (L === "face_not_clear") return `The uploaded image did not provide a sufficiently clear face for reliable prediction.`;
  return `Upload a valid face image and click the prediction button to view the result.`;
}

function getAudioResultText(label, conf) {
  const L = (label || "").toLowerCase();
  const c = Math.round((Number(conf || 0)) * 100);

  if (L === "low") return `The uploaded audio file was classified as low stress with ${c}% confidence.`;
  if (L === "medium") return `The uploaded audio file was classified as medium stress with ${c}% confidence.`;
  if (L === "high") return `The uploaded audio file was classified as high stress with ${c}% confidence.`;
  if (L === "audio_not_clear") return `The uploaded audio did not provide a sufficiently clear speech signal for reliable prediction.`;
  return `Upload a valid audio file and click the prediction button to view the result.`;
}

function getFusionResultText(label, conf) {
  const L = (label || "").toLowerCase();
  const c = Math.round((Number(conf || 0)) * 100);

  if (L === "low") return `The uploaded multimodal input was classified as low stress with ${c}% fusion confidence.`;
  if (L === "medium") return `The uploaded multimodal input was classified as medium stress with ${c}% fusion confidence.`;
  if (L === "high") return `The uploaded multimodal input was classified as high stress with ${c}% fusion confidence.`;
  return `Upload both face and audio inputs and click the prediction button to view the multimodal result.`;
}

/* =========================================
   FACE DASHBOARD
========================================= */
function resetFaceResultUI() {
  const badge = $("faceResultBadge");
  const predLabel = $("facePredLabel");
  const predText = $("facePredText");
  const confValue = $("faceConfValue");
  const confBar = $("faceConfBar");
  const tipsText = $("faceTipsText");

  const probLow = $("faceProbLow");
  const probMed = $("faceProbMed");
  const probHigh = $("faceProbHigh");

  const probLowBar = $("faceProbLowBar");
  const probMedBar = $("faceProbMedBar");
  const probHighBar = $("faceProbHighBar");

  if (badge) {
    badge.className = "result-badge neutral";
    badge.textContent = "Waiting for prediction";
  }

  if (predLabel) predLabel.textContent = "No prediction yet";
  if (predText) predText.textContent = "Upload a valid face image and click the prediction button to view the result.";

  if (confValue) confValue.textContent = "0%";
  if (confBar) confBar.style.width = "0%";

  if (probLow) probLow.textContent = "0%";
  if (probMed) probMed.textContent = "0%";
  if (probHigh) probHigh.textContent = "0%";

  if (probLowBar) probLowBar.style.width = "0%";
  if (probMedBar) probMedBar.style.width = "0%";
  if (probHighBar) probHighBar.style.width = "0%";

  if (tipsText) {
    tipsText.textContent = "The result guidance and professional interpretation will appear here after prediction.";
  }
}

function setFaceLoadingUI() {
  const badge = $("faceResultBadge");
  const predLabel = $("facePredLabel");
  const predText = $("facePredText");
  const tipsText = $("faceTipsText");

  if (badge) {
    badge.className = "result-badge warning";
    badge.textContent = "Processing";
  }

  if (predLabel) predLabel.textContent = "Running face prediction";
  if (predText) predText.textContent = "The uploaded image is being analyzed by the face model.";
  if (tipsText) tipsText.textContent = "Please wait while the system processes the face image and computes stress probabilities.";
}

function updateFaceResultUI(data) {
  const label = data.face_pred || "unknown";
  const conf = Number(data.face_conf || 0);

  const probs = data.face_probs || {};
  const low = Number(probs.low || 0);
  const medium = Number(probs.medium || 0);
  const high = Number(probs.high || 0);

  const badge = $("faceResultBadge");
  const predLabel = $("facePredLabel");
  const predText = $("facePredText");
  const confValue = $("faceConfValue");
  const confBar = $("faceConfBar");
  const tipsText = $("faceTipsText");

  const probLow = $("faceProbLow");
  const probMed = $("faceProbMed");
  const probHigh = $("faceProbHigh");

  const probLowBar = $("faceProbLowBar");
  const probMedBar = $("faceProbMedBar");
  const probHighBar = $("faceProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getFaceBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getFaceResultTitle(label);
  if (predText) predText.textContent = getFaceResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (probLow) probLow.textContent = formatPercent(low);
  if (probMed) probMed.textContent = formatPercent(medium);
  if (probHigh) probHigh.textContent = formatPercent(high);

  if (probLowBar) probLowBar.style.width = `${clampPercent(low)}%`;
  if (probMedBar) probMedBar.style.width = `${clampPercent(medium)}%`;
  if (probHighBar) probHighBar.style.width = `${clampPercent(high)}%`;

  if (tipsText) tipsText.textContent = getFaceGuidance(label, conf);
}

function updateFaceErrorUI(message) {
  const badge = $("faceResultBadge");
  const predLabel = $("facePredLabel");
  const predText = $("facePredText");
  const tipsText = $("faceTipsText");

  if (badge) {
    badge.className = "result-badge warning";
    badge.textContent = "Prediction error";
  }

  if (predLabel) predLabel.textContent = "Unable to predict";
  if (predText) predText.textContent = message || "An error occurred while processing the image.";
  if (tipsText) {
    tipsText.textContent = "Use a clear frontal human face image with good lighting and try again.";
  }
}

function setupFacePreview() {
  const input = $("face_file");
  const previewImg = $("facePreviewImage");
  const placeholder = $("facePreviewPlaceholder");
  const fileMeta = $("faceFileMeta");

  if (!input) return;

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];

    if (!file) {
      if (previewImg) {
        previewImg.src = "";
        previewImg.style.display = "none";
      }
      if (placeholder) {
        placeholder.style.display = "block";
        placeholder.textContent = "Uploaded image preview will appear here";
      }
      if (fileMeta) {
        fileMeta.innerHTML = "<span>No file selected</span>";
      }
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    if (previewImg) {
      previewImg.src = objectUrl;
      previewImg.style.display = "block";
    }

    if (placeholder) {
      placeholder.style.display = "none";
    }

    if (fileMeta) {
      const sizeKB = (file.size / 1024).toFixed(1);
      fileMeta.innerHTML = `<span><strong>Selected:</strong> ${file.name} (${sizeKB} KB)</span>`;
    }
  });
}

function setupFaceForm() {
  const form = $("faceUploadForm");
  const fileInput = $("face_file");
  const clearBtn = $("clearFaceBtn");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const file = fileInput && fileInput.files ? fileInput.files[0] : null;
      if (!file) {
        alert("Please choose a face image first.");
        return;
      }

      try {
        setFaceLoadingUI();
        const fd = new FormData();
        fd.append("face", file);
        const data = await postForm("/predict_upload", fd);
        updateFaceResultUI(data);
      } catch (err) {
        updateFaceErrorUI(err.message);
        alert(err.message);
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (fileInput) fileInput.value = "";

      const previewImg = $("facePreviewImage");
      const placeholder = $("facePreviewPlaceholder");
      const fileMeta = $("faceFileMeta");

      if (previewImg) {
        previewImg.src = "";
        previewImg.style.display = "none";
      }

      if (placeholder) {
        placeholder.style.display = "block";
        placeholder.textContent = "Uploaded image preview will appear here";
      }

      if (fileMeta) {
        fileMeta.innerHTML = "<span>No file selected</span>";
      }

      resetFaceResultUI();
    });
  }
}

/* =========================================
   AUDIO DASHBOARD
========================================= */
function resetAudioResultUI() {
  const badge = $("audioResultBadge");
  const predLabel = $("audioPredLabel");
  const predText = $("audioPredText");
  const confValue = $("audioConfValue");
  const confBar = $("audioConfBar");
  const tipsText = $("audioTipsText");

  const probLow = $("audioProbLow");
  const probMed = $("audioProbMed");
  const probHigh = $("audioProbHigh");

  const probLowBar = $("audioProbLowBar");
  const probMedBar = $("audioProbMedBar");
  const probHighBar = $("audioProbHighBar");

  if (badge) {
    badge.className = "result-badge neutral";
    badge.textContent = "Waiting for prediction";
  }

  if (predLabel) predLabel.textContent = "No prediction yet";
  if (predText) predText.textContent = "Upload a valid audio file and click the prediction button to view the result.";

  if (confValue) confValue.textContent = "0%";
  if (confBar) confBar.style.width = "0%";

  if (probLow) probLow.textContent = "0%";
  if (probMed) probMed.textContent = "0%";
  if (probHigh) probHigh.textContent = "0%";

  if (probLowBar) probLowBar.style.width = "0%";
  if (probMedBar) probMedBar.style.width = "0%";
  if (probHighBar) probHighBar.style.width = "0%";

  if (tipsText) {
    tipsText.textContent = "The result guidance and professional interpretation will appear here after prediction.";
  }
}

function setAudioLoadingUI() {
  const badge = $("audioResultBadge");
  const predLabel = $("audioPredLabel");
  const predText = $("audioPredText");
  const tipsText = $("audioTipsText");

  if (badge) {
    badge.className = "result-badge warning";
    badge.textContent = "Processing";
  }

  if (predLabel) predLabel.textContent = "Running audio prediction";
  if (predText) predText.textContent = "The uploaded voice sample is being analyzed by the audio model.";
  if (tipsText) tipsText.textContent = "Please wait while the system processes the audio file and computes stress probabilities.";
}

function updateAudioResultUI(data) {
  const label = data.audio_pred || "unknown";
  const conf = Number(data.audio_conf || 0);

  const probs = data.audio_probs || {};
  const low = Number(probs.low || 0);
  const medium = Number(probs.medium || 0);
  const high = Number(probs.high || 0);

  const badge = $("audioResultBadge");
  const predLabel = $("audioPredLabel");
  const predText = $("audioPredText");
  const confValue = $("audioConfValue");
  const confBar = $("audioConfBar");
  const tipsText = $("audioTipsText");

  const probLow = $("audioProbLow");
  const probMed = $("audioProbMed");
  const probHigh = $("audioProbHigh");

  const probLowBar = $("audioProbLowBar");
  const probMedBar = $("audioProbMedBar");
  const probHighBar = $("audioProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getAudioBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getAudioResultTitle(label);
  if (predText) predText.textContent = getAudioResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (probLow) probLow.textContent = formatPercent(low);
  if (probMed) probMed.textContent = formatPercent(medium);
  if (probHigh) probHigh.textContent = formatPercent(high);

  if (probLowBar) probLowBar.style.width = `${clampPercent(low)}%`;
  if (probMedBar) probMedBar.style.width = `${clampPercent(medium)}%`;
  if (probHighBar) probHighBar.style.width = `${clampPercent(high)}%`;

  if (tipsText) tipsText.textContent = getAudioGuidance(label, conf);
}

function updateAudioErrorUI(message) {
  const badge = $("audioResultBadge");
  const predLabel = $("audioPredLabel");
  const predText = $("audioPredText");
  const tipsText = $("audioTipsText");

  if (badge) {
    badge.className = "result-badge warning";
    badge.textContent = "Prediction error";
  }

  if (predLabel) predLabel.textContent = "Unable to predict";
  if (predText) predText.textContent = message || "An error occurred while processing the audio file.";
  if (tipsText) {
    tipsText.textContent = "Use a clear WAV speech recording with low background noise and try again.";
  }
}

function setupAudioPreview() {
  const input = $("audio_file");
  const fileMeta = $("audioFileMeta");
  const previewText = $("audioPreviewText");
  const player = $("audioPreviewPlayer");

  if (!input) return;

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];

    if (!file) {
      if (fileMeta) fileMeta.innerHTML = "<span>No file selected</span>";
      if (previewText) previewText.textContent = "Uploaded audio details and playback preview will appear here";
      if (player) {
        player.src = "";
        player.style.display = "none";
      }
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const sizeKB = (file.size / 1024).toFixed(1);

    if (fileMeta) {
      fileMeta.innerHTML = `<span><strong>Selected:</strong> ${file.name} (${sizeKB} KB)</span>`;
    }

    if (previewText) {
      previewText.textContent = `Selected audio file: ${file.name}. You can review the playback below before running prediction.`;
    }

    if (player) {
      player.src = objectUrl;
      player.style.display = "block";
    }
  });
}

function setupAudioForm() {
  const form = $("audioUploadForm");
  const fileInput = $("audio_file");
  const clearBtn = $("clearAudioBtn");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const file = fileInput && fileInput.files ? fileInput.files[0] : null;
      if (!file) {
        alert("Please choose an audio file first.");
        return;
      }

      try {
        setAudioLoadingUI();
        const fd = new FormData();
        fd.append("audio", file);
        const data = await postForm("/predict_upload", fd);
        updateAudioResultUI(data);
      } catch (err) {
        updateAudioErrorUI(err.message);
        alert(err.message);
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (fileInput) fileInput.value = "";

      const fileMeta = $("audioFileMeta");
      const previewText = $("audioPreviewText");
      const player = $("audioPreviewPlayer");

      if (fileMeta) fileMeta.innerHTML = "<span>No file selected</span>";
      if (previewText) previewText.textContent = "Uploaded audio details and playback preview will appear here";
      if (player) {
        player.src = "";
        player.style.display = "none";
      }

      resetAudioResultUI();
    });
  }
}

/* =========================================
   FUSION DASHBOARD
========================================= */
function setFusionBranchPanel(prefix, label, conf, probs, titleFn, textFn, badgeFn) {
  const badge = $(`${prefix}MiniBadge`);
  const title = $(`${prefix}PanelTitle`);
  const text = $(`${prefix}MiniText`);
  const confEl = $(`${prefix}MiniConf`);
  const confBar = $(`${prefix}MiniConfBar`);

  const lowEl = $(`${prefix}ProbLow`);
  const medEl = $(`${prefix}ProbMed`);
  const highEl = $(`${prefix}ProbHigh`);

  const lowBar = $(`${prefix}ProbLowBar`);
  const medBar = $(`${prefix}ProbMedBar`);
  const highBar = $(`${prefix}ProbHighBar`);

  const p = probs || {};
  const low = Number(p.low || 0);
  const med = Number(p.medium || 0);
  const high = Number(p.high || 0);

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = badgeFn(label);
  }

  if (title) title.textContent = titleFn(label);
  if (text) text.textContent = textFn(label, conf);

  if (confEl) confEl.textContent = formatPercent(conf || 0);
  if (confBar) confBar.style.width = `${clampPercent(conf || 0)}%`;

  if (lowEl) lowEl.textContent = formatPercent(low);
  if (medEl) medEl.textContent = formatPercent(med);
  if (highEl) highEl.textContent = formatPercent(high);

  if (lowBar) lowBar.style.width = `${clampPercent(low)}%`;
  if (medBar) medBar.style.width = `${clampPercent(med)}%`;
  if (highBar) highBar.style.width = `${clampPercent(high)}%`;
}

function resetFusionResultUI() {
  const badge = $("fusionResultBadge");
  const predLabel = $("fusionPredLabel");
  const predText = $("fusionPredText");
  const confValue = $("fusionConfValue");
  const confBar = $("fusionConfBar");
  const tipsText = $("fusionTipsText");

  const probLow = $("fusionProbLow");
  const probMed = $("fusionProbMed");
  const probHigh = $("fusionProbHigh");

  const probLowBar = $("fusionProbLowBar");
  const probMedBar = $("fusionProbMedBar");
  const probHighBar = $("fusionProbHighBar");

  if (badge) {
    badge.className = "result-badge neutral";
    badge.textContent = "Waiting for prediction";
  }

  if (predLabel) predLabel.textContent = "No prediction yet";
  if (predText) predText.textContent = "Upload both face and audio inputs and click the prediction button to view the multimodal result.";

  if (confValue) confValue.textContent = "0%";
  if (confBar) confBar.style.width = "0%";

  if (probLow) probLow.textContent = "0%";
  if (probMed) probMed.textContent = "0%";
  if (probHigh) probHigh.textContent = "0%";

  if (probLowBar) probLowBar.style.width = "0%";
  if (probMedBar) probMedBar.style.width = "0%";
  if (probHighBar) probHighBar.style.width = "0%";

  if (tipsText) {
    tipsText.textContent = "The final multimodal interpretation will appear here after prediction.";
  }

  setFusionBranchPanel(
    "fusionFace",
    "unknown",
    0,
    { low: 0, medium: 0, high: 0 },
    getFaceResultTitle,
    getFaceResultText,
    getFaceBadgeText
  );

  setFusionBranchPanel(
    "fusionAudio",
    "unknown",
    0,
    { low: 0, medium: 0, high: 0 },
    getAudioResultTitle,
    getAudioResultText,
    getAudioBadgeText
  );
}

function setFusionLoadingUI() {
  const badge = $("fusionResultBadge");
  const predLabel = $("fusionPredLabel");
  const predText = $("fusionPredText");
  const tipsText = $("fusionTipsText");

  if (badge) {
    badge.className = "result-badge warning";
    badge.textContent = "Processing";
  }

  if (predLabel) predLabel.textContent = "Running fusion prediction";
  if (predText) predText.textContent = "The uploaded face image and audio file are being analyzed together by the multimodal system.";
  if (tipsText) tipsText.textContent = "Please wait while the system processes both modalities and computes fusion probabilities.";
}

function updateFusionResultUI(data) {
  const label = data.fusion_pred || "unknown";
  const conf = Number(data.fusion_conf || 0);

  const probs = data.fusion_probs || {};
  const low = Number(probs.low || 0);
  const medium = Number(probs.medium || 0);
  const high = Number(probs.high || 0);

  const faceLabel = data.face_pred || "unknown";
  const faceConf = Number(data.face_conf || 0);
  const faceProbs = data.face_probs || {};

  const audioLabel = data.audio_pred || "unknown";
  const audioConf = Number(data.audio_conf || 0);
  const audioProbs = data.audio_probs || {};

  const badge = $("fusionResultBadge");
  const predLabel = $("fusionPredLabel");
  const predText = $("fusionPredText");
  const confValue = $("fusionConfValue");
  const confBar = $("fusionConfBar");
  const tipsText = $("fusionTipsText");

  const probLow = $("fusionProbLow");
  const probMed = $("fusionProbMed");
  const probHigh = $("fusionProbHigh");

  const probLowBar = $("fusionProbLowBar");
  const probMedBar = $("fusionProbMedBar");
  const probHighBar = $("fusionProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getFusionBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getFusionResultTitle(label);
  if (predText) predText.textContent = getFusionResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (probLow) probLow.textContent = formatPercent(low);
  if (probMed) probMed.textContent = formatPercent(medium);
  if (probHigh) probHigh.textContent = formatPercent(high);

  if (probLowBar) probLowBar.style.width = `${clampPercent(low)}%`;
  if (probMedBar) probMedBar.style.width = `${clampPercent(medium)}%`;
  if (probHighBar) probHighBar.style.width = `${clampPercent(high)}%`;

  if (tipsText) tipsText.textContent = getFusionGuidance(label, conf);

  setFusionBranchPanel(
    "fusionFace",
    faceLabel,
    faceConf,
    faceProbs,
    getFaceResultTitle,
    getFaceResultText,
    getFaceBadgeText
  );

  setFusionBranchPanel(
    "fusionAudio",
    audioLabel,
    audioConf,
    audioProbs,
    getAudioResultTitle,
    getAudioResultText,
    getAudioBadgeText
  );
}

function updateFusionErrorUI(message) {
  const badge = $("fusionResultBadge");
  const predLabel = $("fusionPredLabel");
  const predText = $("fusionPredText");
  const tipsText = $("fusionTipsText");

  if (badge) {
    badge.className = "result-badge warning";
    badge.textContent = "Prediction error";
  }

  if (predLabel) predLabel.textContent = "Unable to predict";
  if (predText) predText.textContent = message || "An error occurred while processing the multimodal input.";
  if (tipsText) {
    tipsText.textContent = "Use a clear frontal face image and a clear WAV speech recording, then try again.";
  }

  setFusionBranchPanel(
    "fusionFace",
    "unknown",
    0,
    { low: 0, medium: 0, high: 0 },
    getFaceResultTitle,
    getFaceResultText,
    getFaceBadgeText
  );

  setFusionBranchPanel(
    "fusionAudio",
    "unknown",
    0,
    { low: 0, medium: 0, high: 0 },
    getAudioResultTitle,
    getAudioResultText,
    getAudioBadgeText
  );
}

function setupFusionFacePreview() {
  const input = $("fusion_face_file");
  const previewImg = $("fusionFacePreviewImage");
  const placeholder = $("fusionFacePreviewPlaceholder");
  const fileMeta = $("fusionFaceFileMeta");
  const status = $("fusionFaceStatus");

  if (!input) return;

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];

    if (!file) {
      if (previewImg) {
        previewImg.src = "";
        previewImg.style.display = "none";
      }

      if (placeholder) {
        placeholder.style.display = "block";
        placeholder.textContent = "Uploaded face image preview will appear here";
      }

      if (fileMeta) fileMeta.innerHTML = "<span>No face image selected</span>";
      if (status) status.textContent = "Not uploaded";
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const sizeKB = (file.size / 1024).toFixed(1);

    if (previewImg) {
      previewImg.src = objectUrl;
      previewImg.style.display = "block";
    }

    if (placeholder) {
      placeholder.style.display = "none";
    }

    if (fileMeta) {
      fileMeta.innerHTML = `<span><strong>Selected:</strong> ${file.name} (${sizeKB} KB)</span>`;
    }

    if (status) status.textContent = "Ready";
  });
}

function setupFusionAudioPreview() {
  const input = $("fusion_audio_file");
  const fileMeta = $("fusionAudioFileMeta");
  const previewText = $("fusionAudioPreviewText");
  const player = $("fusionAudioPreviewPlayer");
  const status = $("fusionAudioStatus");

  if (!input) return;

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];

    if (!file) {
      if (fileMeta) fileMeta.innerHTML = "<span>No audio file selected</span>";
      if (previewText) previewText.textContent = "Uploaded audio details and playback preview will appear here";
      if (player) {
        player.src = "";
        player.style.display = "none";
      }
      if (status) status.textContent = "Not uploaded";
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const sizeKB = (file.size / 1024).toFixed(1);

    if (fileMeta) {
      fileMeta.innerHTML = `<span><strong>Selected:</strong> ${file.name} (${sizeKB} KB)</span>`;
    }

    if (previewText) {
      previewText.textContent = `Selected audio file: ${file.name}. You can review the playback below before running fusion prediction.`;
    }

    if (player) {
      player.src = objectUrl;
      player.style.display = "block";
    }

    if (status) status.textContent = "Ready";
  });
}

function setupFusionForm() {
  const form = $("fusionUploadForm");
  const faceInput = $("fusion_face_file");
  const audioInput = $("fusion_audio_file");
  const clearBtn = $("clearFusionBtn");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const faceFile = faceInput && faceInput.files ? faceInput.files[0] : null;
      const audioFile = audioInput && audioInput.files ? audioInput.files[0] : null;

      if (!faceFile || !audioFile) {
        alert("Please upload both a face image and an audio file first.");
        return;
      }

      try {
        setFusionLoadingUI();

        const fd = new FormData();
        fd.append("face", faceFile);
        fd.append("audio", audioFile);

        const data = await postForm("/predict_upload", fd);
        updateFusionResultUI(data);
      } catch (err) {
        updateFusionErrorUI(err.message);
        alert(err.message);
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (faceInput) faceInput.value = "";
      if (audioInput) audioInput.value = "";

      const facePreviewImg = $("fusionFacePreviewImage");
      const facePlaceholder = $("fusionFacePreviewPlaceholder");
      const faceFileMeta = $("fusionFaceFileMeta");
      const faceStatus = $("fusionFaceStatus");

      const audioFileMeta = $("fusionAudioFileMeta");
      const audioPreviewText = $("fusionAudioPreviewText");
      const audioPlayer = $("fusionAudioPreviewPlayer");
      const audioStatus = $("fusionAudioStatus");

      if (facePreviewImg) {
        facePreviewImg.src = "";
        facePreviewImg.style.display = "none";
      }

      if (facePlaceholder) {
        facePlaceholder.style.display = "block";
        facePlaceholder.textContent = "Uploaded face image preview will appear here";
      }

      if (faceFileMeta) faceFileMeta.innerHTML = "<span>No face image selected</span>";
      if (faceStatus) faceStatus.textContent = "Not uploaded";

      if (audioFileMeta) audioFileMeta.innerHTML = "<span>No audio file selected</span>";
      if (audioPreviewText) audioPreviewText.textContent = "Uploaded audio details and playback preview will appear here";

      if (audioPlayer) {
        audioPlayer.src = "";
        audioPlayer.style.display = "none";
      }

      if (audioStatus) audioStatus.textContent = "Not uploaded";

      resetFusionResultUI();
    });
  }
}

/* =========================================
   LIVE DASHBOARD
========================================= */
let liveStream = null;
let liveFaceTimer = null;
let liveAudioTimer = null;
let liveAudioContext = null;
let liveAudioProcessor = null;
let liveAudioSource = null;
let liveAudioChunks = [];
let liveAudioChunkSamples = 0;
let currentLiveMode = "face";

function encodeWavFromFloat32(samples, sampleRate) {
  const numFrames = samples.length;
  const buffer = new ArrayBuffer(44 + numFrames * 2);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + numFrames * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, numFrames * 2, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    let s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function getLiveFaceBadgeText(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low Stress";
  if (L === "medium") return "Medium Stress";
  if (L === "high") return "High Stress";
  if (L === "face_not_clear") return "Face Not Clear";
  return "Waiting for live input";
}

function getLiveAudioBadgeText(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low Stress";
  if (L === "medium") return "Medium Stress";
  if (L === "high") return "High Stress";
  if (L === "audio_not_clear") return "Audio Not Clear";
  return "Waiting for live input";
}

function getLiveFusionBadgeText(label) {
  const L = (label || "").toLowerCase();
  if (L === "low") return "Low Stress";
  if (L === "medium") return "Medium Stress";
  if (L === "high") return "High Stress";
  return "Waiting for live result";
}

function updateLiveModeHeading() {
  const title = $("liveCurrentModeTitle");
  if (!title) return;

  if (currentLiveMode === "face") {
    title.textContent = "Face live result";
  } else if (currentLiveMode === "audio") {
    title.textContent = "Audio live result";
  } else {
    title.textContent = "Fusion live result";
  }
}

function resetLiveFaceUI() {
  const badge = $("liveFaceResultBadge");
  const label = $("liveFacePredLabel");
  const text = $("liveFacePredText");
  const confValue = $("liveFaceConfValue");
  const confBar = $("liveFaceConfBar");

  const low = $("liveFaceProbLow");
  const med = $("liveFaceProbMed");
  const high = $("liveFaceProbHigh");

  const lowBar = $("liveFaceProbLowBar");
  const medBar = $("liveFaceProbMedBar");
  const highBar = $("liveFaceProbHighBar");

  if (badge) {
    badge.className = "result-badge neutral";
    badge.textContent = "Waiting for live input";
  }
  if (label) label.textContent = "No live face prediction yet";
  if (text) text.textContent = "Face-based result appears here.";

  if (confValue) confValue.textContent = "0%";
  if (confBar) confBar.style.width = "0%";

  if (low) low.textContent = "0%";
  if (med) med.textContent = "0%";
  if (high) high.textContent = "0%";

  if (lowBar) lowBar.style.width = "0%";
  if (medBar) medBar.style.width = "0%";
  if (highBar) highBar.style.width = "0%";
}

function resetLiveAudioUI() {
  const badge = $("liveAudioResultBadge");
  const label = $("liveAudioPredLabel");
  const text = $("liveAudioPredText");
  const confValue = $("liveAudioConfValue");
  const confBar = $("liveAudioConfBar");

  const low = $("liveAudioProbLow");
  const med = $("liveAudioProbMed");
  const high = $("liveAudioProbHigh");

  const lowBar = $("liveAudioProbLowBar");
  const medBar = $("liveAudioProbMedBar");
  const highBar = $("liveAudioProbHighBar");

  if (badge) {
    badge.className = "result-badge neutral";
    badge.textContent = "Waiting for live input";
  }
  if (label) label.textContent = "No live audio prediction yet";
  if (text) text.textContent = "Audio-based result appears here.";

  if (confValue) confValue.textContent = "0%";
  if (confBar) confBar.style.width = "0%";

  if (low) low.textContent = "0%";
  if (med) med.textContent = "0%";
  if (high) high.textContent = "0%";

  if (lowBar) lowBar.style.width = "0%";
  if (medBar) medBar.style.width = "0%";
  if (highBar) highBar.style.width = "0%";
}

function resetLiveCurrentResultUI() {
  const badge = $("liveFusionResultBadge");
  const label = $("liveFusionPredLabel");
  const text = $("liveFusionPredText");
  const confValue = $("liveFusionConfValue");
  const confBar = $("liveFusionConfBar");
  const tips = $("liveFusionTipsText");

  const low = $("liveFusionProbLow");
  const med = $("liveFusionProbMed");
  const high = $("liveFusionProbHigh");

  const lowBar = $("liveFusionProbLowBar");
  const medBar = $("liveFusionProbMedBar");
  const highBar = $("liveFusionProbHighBar");

  if (badge) {
    badge.className = "result-badge neutral";
    badge.textContent = "Waiting for live result";
  }

  if (label) label.textContent = "No live prediction yet";
  if (text) text.textContent = "Start live monitoring to view the current stress level and probability values.";

  if (confValue) confValue.textContent = "0%";
  if (confBar) confBar.style.width = "0%";

  if (low) low.textContent = "0%";
  if (med) med.textContent = "0%";
  if (high) high.textContent = "0%";

  if (lowBar) lowBar.style.width = "0%";
  if (medBar) medBar.style.width = "0%";
  if (highBar) highBar.style.width = "0%";

  if (tips) {
    tips.textContent = "During live mode, the result shown here updates continuously based on the selected monitoring mode.";
  }
}

function setLiveStreamStatus(isLive, text = "") {
  const dot = $("streamDot");
  const statusText = $("streamStatusText");
  const placeholder = $("liveVideoPlaceholder");
  const video = $("liveVideo");

  if (dot) {
    dot.classList.toggle("live", !!isLive);
  }

  if (statusText) {
    statusText.textContent = text || (isLive ? "Stream running" : "Stream stopped");
  }

  if (placeholder && video) {
    const hasStream = video.srcObject != null;
    placeholder.style.display = hasStream ? "none" : "flex";
  }
}

function updateLiveCurrentFromFace(data) {
  if (!data || !data.face_probs) return;

  const label = data.face_pred || "unknown";
  const conf = Number(data.face_conf || 0);
  const probs = data.face_probs || {};

  const badge = $("liveFusionResultBadge");
  const predLabel = $("liveFusionPredLabel");
  const predText = $("liveFusionPredText");
  const confValue = $("liveFusionConfValue");
  const confBar = $("liveFusionConfBar");
  const tips = $("liveFusionTipsText");

  const low = $("liveFusionProbLow");
  const med = $("liveFusionProbMed");
  const high = $("liveFusionProbHigh");

  const lowBar = $("liveFusionProbLowBar");
  const medBar = $("liveFusionProbMedBar");
  const highBar = $("liveFusionProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getLiveFaceBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getFaceResultTitle(label);
  if (predText) predText.textContent = getFaceResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (low) low.textContent = formatPercent(probs.low || 0);
  if (med) med.textContent = formatPercent(probs.medium || 0);
  if (high) high.textContent = formatPercent(probs.high || 0);

  if (lowBar) lowBar.style.width = `${clampPercent(probs.low || 0)}%`;
  if (medBar) medBar.style.width = `${clampPercent(probs.medium || 0)}%`;
  if (highBar) highBar.style.width = `${clampPercent(probs.high || 0)}%`;

  if (tips) tips.textContent = getFaceGuidance(label, conf);
}

function updateLiveCurrentFromAudio(data) {
  if (!data || !data.audio_probs) return;

  const label = data.audio_pred || "unknown";
  const conf = Number(data.audio_conf || 0);
  const probs = data.audio_probs || {};

  const badge = $("liveFusionResultBadge");
  const predLabel = $("liveFusionPredLabel");
  const predText = $("liveFusionPredText");
  const confValue = $("liveFusionConfValue");
  const confBar = $("liveFusionConfBar");
  const tips = $("liveFusionTipsText");

  const low = $("liveFusionProbLow");
  const med = $("liveFusionProbMed");
  const high = $("liveFusionProbHigh");

  const lowBar = $("liveFusionProbLowBar");
  const medBar = $("liveFusionProbMedBar");
  const highBar = $("liveFusionProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getLiveAudioBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getAudioResultTitle(label);
  if (predText) predText.textContent = getAudioResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (low) low.textContent = formatPercent(probs.low || 0);
  if (med) med.textContent = formatPercent(probs.medium || 0);
  if (high) high.textContent = formatPercent(probs.high || 0);

  if (lowBar) lowBar.style.width = `${clampPercent(probs.low || 0)}%`;
  if (medBar) medBar.style.width = `${clampPercent(probs.medium || 0)}%`;
  if (highBar) highBar.style.width = `${clampPercent(probs.high || 0)}%`;

  if (tips) tips.textContent = getAudioGuidance(label, conf);
}

function updateLiveCurrentFromFusion(data) {
  if (!data || !data.fusion_probs) return;

  const label = data.fusion_pred || "unknown";
  const conf = Number(data.fusion_conf || 0);
  const probs = data.fusion_probs || {};
  const tips = $("liveFusionTipsText");

  const badge = $("liveFusionResultBadge");
  const predLabel = $("liveFusionPredLabel");
  const predText = $("liveFusionPredText");
  const confValue = $("liveFusionConfValue");
  const confBar = $("liveFusionConfBar");

  const low = $("liveFusionProbLow");
  const med = $("liveFusionProbMed");
  const high = $("liveFusionProbHigh");

  const lowBar = $("liveFusionProbLowBar");
  const medBar = $("liveFusionProbMedBar");
  const highBar = $("liveFusionProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getLiveFusionBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getFusionResultTitle(label);
  if (predText) predText.textContent = getFusionResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (low) low.textContent = formatPercent(probs.low || 0);
  if (med) med.textContent = formatPercent(probs.medium || 0);
  if (high) high.textContent = formatPercent(probs.high || 0);

  if (lowBar) lowBar.style.width = `${clampPercent(probs.low || 0)}%`;
  if (medBar) medBar.style.width = `${clampPercent(probs.medium || 0)}%`;
  if (highBar) highBar.style.width = `${clampPercent(probs.high || 0)}%`;

  if (tips) tips.textContent = getFusionGuidance(label, conf);
}

function updateLiveFaceUI(data) {
  if (!data || !data.face_probs) return;

  const label = data.face_pred || "unknown";
  const conf = Number(data.face_conf || 0);
  const probs = data.face_probs || {};

  const badge = $("liveFaceResultBadge");
  const predLabel = $("liveFacePredLabel");
  const predText = $("liveFacePredText");
  const confValue = $("liveFaceConfValue");
  const confBar = $("liveFaceConfBar");

  const low = $("liveFaceProbLow");
  const med = $("liveFaceProbMed");
  const high = $("liveFaceProbHigh");

  const lowBar = $("liveFaceProbLowBar");
  const medBar = $("liveFaceProbMedBar");
  const highBar = $("liveFaceProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getLiveFaceBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getFaceResultTitle(label);
  if (predText) predText.textContent = getFaceResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (low) low.textContent = formatPercent(probs.low || 0);
  if (med) med.textContent = formatPercent(probs.medium || 0);
  if (high) high.textContent = formatPercent(probs.high || 0);

  if (lowBar) lowBar.style.width = `${clampPercent(probs.low || 0)}%`;
  if (medBar) medBar.style.width = `${clampPercent(probs.medium || 0)}%`;
  if (highBar) highBar.style.width = `${clampPercent(probs.high || 0)}%`;
}

function updateLiveAudioUI(data) {
  if (!data || !data.audio_probs) return;

  const label = data.audio_pred || "unknown";
  const conf = Number(data.audio_conf || 0);
  const probs = data.audio_probs || {};

  const badge = $("liveAudioResultBadge");
  const predLabel = $("liveAudioPredLabel");
  const predText = $("liveAudioPredText");
  const confValue = $("liveAudioConfValue");
  const confBar = $("liveAudioConfBar");

  const low = $("liveAudioProbLow");
  const med = $("liveAudioProbMed");
  const high = $("liveAudioProbHigh");

  const lowBar = $("liveAudioProbLowBar");
  const medBar = $("liveAudioProbMedBar");
  const highBar = $("liveAudioProbHighBar");

  if (badge) {
    badge.className = `result-badge ${getBadgeClass(label)}`;
    badge.textContent = getLiveAudioBadgeText(label);
  }

  if (predLabel) predLabel.textContent = getAudioResultTitle(label);
  if (predText) predText.textContent = getAudioResultText(label, conf);

  if (confValue) confValue.textContent = formatPercent(conf);
  if (confBar) confBar.style.width = `${clampPercent(conf)}%`;

  if (low) low.textContent = formatPercent(probs.low || 0);
  if (med) med.textContent = formatPercent(probs.medium || 0);
  if (high) high.textContent = formatPercent(probs.high || 0);

  if (lowBar) lowBar.style.width = `${clampPercent(probs.low || 0)}%`;
  if (medBar) medBar.style.width = `${clampPercent(probs.medium || 0)}%`;
  if (highBar) highBar.style.width = `${clampPercent(probs.high || 0)}%`;
}

function setupLiveModeSelection() {
  const radios = document.querySelectorAll('input[name="liveMode"]');
  if (!radios.length) return;

  radios.forEach((radio) => {
    radio.addEventListener("change", () => {
      currentLiveMode = radio.value;
      updateLiveModeHeading();
      resetLiveCurrentResultUI();
    });
  });

  updateLiveModeHeading();
}

async function startLiveMonitoring() {
  if (liveStream) return;

  const video = $("liveVideo");
  if (!video) return;

  try {
    liveStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    video.srcObject = liveStream;
    setLiveStreamStatus(true, "Requesting stream...");

    await video.play().catch(() => {});
    setLiveStreamStatus(true, `Live monitoring active (${currentLiveMode})`);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    liveFaceTimer = setInterval(async () => {
      if (!liveStream) return;
      if (currentLiveMode !== "face" && currentLiveMode !== "both") return;
      if (!video.videoWidth || !video.videoHeight) return;

      try {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const blob = await new Promise((resolve) => {
          canvas.toBlob(resolve, "image/jpeg", 0.85);
        });

        if (!blob) return;

        const bytes = await blob.arrayBuffer();
        const data = await postBytes("/predict_frame", bytes, "image/jpeg");

        updateLiveFaceUI(data);

        if (currentLiveMode === "face") {
          updateLiveCurrentFromFace(data);
        }

        if (currentLiveMode === "both" && data.fusion_probs) {
          updateLiveCurrentFromFusion(data);
        }
      } catch (err) {
        console.log("Live face prediction error:", err.message);
      }
    }, 1200);

    liveAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    liveAudioSource = liveAudioContext.createMediaStreamSource(liveStream);
    liveAudioProcessor = liveAudioContext.createScriptProcessor(4096, 1, 1);

    liveAudioChunks = [];
    liveAudioChunkSamples = 0;

    liveAudioProcessor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      liveAudioChunks.push(new Float32Array(input));
      liveAudioChunkSamples += input.length;
    };

    liveAudioSource.connect(liveAudioProcessor);
    liveAudioProcessor.connect(liveAudioContext.destination);

    liveAudioTimer = setInterval(async () => {
      if (!liveStream) return;
      if (currentLiveMode !== "audio" && currentLiveMode !== "both") return;
      if (liveAudioChunkSamples === 0) return;

      try {
        const total = liveAudioChunkSamples;
        const merged = new Float32Array(total);

        let offset = 0;
        for (const chunk of liveAudioChunks) {
          merged.set(chunk, offset);
          offset += chunk.length;
        }

        liveAudioChunks = [];
        liveAudioChunkSamples = 0;

        const sampleRate = liveAudioContext.sampleRate;
        const keepSamples = Math.min(merged.length, Math.floor(sampleRate * 2.0));
        const trimmed = merged.slice(merged.length - keepSamples);

        const wavBlob = encodeWavFromFloat32(trimmed, sampleRate);
        const wavBytes = await wavBlob.arrayBuffer();

        const data = await postBytes("/predict_audio_chunk", wavBytes, "audio/wav");

        updateLiveAudioUI(data);

        if (currentLiveMode === "audio") {
          updateLiveCurrentFromAudio(data);
        }

        if (currentLiveMode === "both" && data.fusion_probs) {
          updateLiveCurrentFromFusion(data);
        }
      } catch (err) {
        console.log("Live audio prediction error:", err.message);
      }
    }, 2400);

  } catch (err) {
    setLiveStreamStatus(false, "Unable to start stream");
    alert(`Live monitoring error: ${err.message}`);
  }
}

async function stopLiveMonitoring() {
  if (liveFaceTimer) {
    clearInterval(liveFaceTimer);
    liveFaceTimer = null;
  }

  if (liveAudioTimer) {
    clearInterval(liveAudioTimer);
    liveAudioTimer = null;
  }

  if (liveAudioProcessor) {
    try { liveAudioProcessor.disconnect(); } catch {}
    liveAudioProcessor = null;
  }

  if (liveAudioSource) {
    try { liveAudioSource.disconnect(); } catch {}
    liveAudioSource = null;
  }

  if (liveAudioContext) {
    try { await liveAudioContext.close(); } catch {}
    liveAudioContext = null;
  }

  liveAudioChunks = [];
  liveAudioChunkSamples = 0;

  if (liveStream) {
    liveStream.getTracks().forEach((track) => track.stop());
    liveStream = null;
  }

  const video = $("liveVideo");
  if (video) {
    video.srcObject = null;
  }

  setLiveStreamStatus(false, "Stream stopped");
  resetLiveFaceUI();
  resetLiveAudioUI();
  resetLiveCurrentResultUI();
  updateLiveModeHeading();
}

function setupLiveControls() {
  const startBtn = $("btnLiveStartNew");
  const stopBtn = $("btnLiveStopNew");

  if (startBtn) {
    startBtn.addEventListener("click", async () => {
      await startLiveMonitoring();
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener("click", async () => {
      await stopLiveMonitoring();
    });
  }
}

/* =========================================
   INIT
========================================= */
document.addEventListener("DOMContentLoaded", () => {
  setupFacePreview();
  setupFaceForm();
  resetFaceResultUI();

  setupAudioPreview();
  setupAudioForm();
  resetAudioResultUI();

  setupFusionFacePreview();
  setupFusionAudioPreview();
  setupFusionForm();
  resetFusionResultUI();

  setupLiveModeSelection();
  setupLiveControls();
  resetLiveFaceUI();
  resetLiveAudioUI();
  resetLiveCurrentResultUI();
  setLiveStreamStatus(false, "Stream stopped");
});

window.addEventListener("beforeunload", async () => {
  if (liveStream) {
    await stopLiveMonitoring();
  }
});