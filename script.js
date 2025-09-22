// Elements
const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementsByClassName('output_canvas')[0];
const canvasCtx = canvasElement.getContext('2d');

const modelSelect = document.getElementById('modelSelect');
const bgMode = document.getElementById('bgMode');
const blurRange = document.getElementById('blurRange');
const bgFile = document.getElementById('bgFile');
const chooseBgBtn = document.getElementById('chooseBg');
const clearBgBtn = document.getElementById('clearBg');
const snapBtn = document.getElementById('snap');
const toggleColorsBtn = document.getElementById('toggleColors');

// Flag to control the color overlays
let colorsEnabled = true;

let backgroundImage = null; // HTMLImageElement when user uploads

// Temp canvas for creating subject cutout
const tempCanvas = document.createElement('canvas');
const tempCtx = tempCanvas.getContext('2d');

// MediaPipe SelfieSegmentation
const selfieSegmentation = new SelfieSegmentation({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
});

selfieSegmentation.setOptions({
  modelSelection: Number(modelSelect.value) // 0 or 1
});

selfieSegmentation.onResults(onResults);

// Start camera using MediaPipe Camera util
const camera = new Camera(videoElement, {
  onFrame: async () => {
    await selfieSegmentation.send({image: videoElement});
  },
  width: 640,
  height: 480
});

camera.start().catch(err => {
  console.error('Camera start failed:', err);
  alert('Unable to start camera. Check permissions or try another browser.');
});

// When results come back from MediaPipe
function onResults(results) {
  if (!results.segmentationMask) return;

  const width = canvasElement.width = videoElement.videoWidth || 640;
  const height = canvasElement.height = videoElement.videoHeight || 480;

  // Draw the original video frame as the base layer.
  canvasCtx.drawImage(results.image, 0, 0, width, height);

  if (colorsEnabled) {
    // If colors are enabled, apply the translucent overlays.
    const mask = results.segmentationMask;

    // Set the global composite operation to 'source-over'
    canvasCtx.globalCompositeOperation = 'source-over';

    // Draw a semi-transparent yellow overlay for the background.
    tempCanvas.width = width;
    tempCanvas.height = height;
    tempCtx.clearRect(0, 0, width, height);
    tempCtx.drawImage(mask, 0, 0, width, height);
    tempCtx.globalCompositeOperation = 'source-out';
    tempCtx.fillStyle = 'rgba(255, 255, 0, 0.5)'; // Translucent yellow
    tempCtx.fillRect(0, 0, width, height);
    canvasCtx.drawImage(tempCanvas, 0, 0, width, height);

    // Draw a semi-transparent red overlay for the person.
    tempCtx.clearRect(0, 0, width, height);
    tempCtx.drawImage(mask, 0, 0, width, height);
    tempCtx.globalCompositeOperation = 'source-in';
    tempCtx.fillStyle = 'rgba(255, 0, 0, 0.5)'; // Translucent red
    tempCtx.fillRect(0, 0, width, height);
    canvasCtx.drawImage(tempCanvas, 0, 0, width, height);
    
    // Reset globalCompositeOperation to default
    canvasCtx.globalCompositeOperation = 'source-over';
  }
}

// UI interactions
modelSelect.addEventListener('change', () => {
  selfieSegmentation.setOptions({ modelSelection: Number(modelSelect.value) });
});

bgMode.addEventListener('change', () => {
  if (bgMode.value === 'image') chooseBgBtn.style.display = 'inline-block';
  else chooseBgBtn.style.display = 'inline-block';
});

chooseBgBtn.addEventListener('click', () => bgFile.click());
bgFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    backgroundImage = img;
  };
  img.src = URL.createObjectURL(file);
});

clearBgBtn.addEventListener('click', () => {
  backgroundImage = null;
  bgFile.value = '';
  bgMode.value = 'blur';
});

snapBtn.addEventListener('click', () => {
  const dataUrl = canvasElement.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'selfie_segmentation_snapshot.png';
  a.click();
});

toggleColorsBtn.addEventListener('click', () => {
    colorsEnabled = !colorsEnabled;
});