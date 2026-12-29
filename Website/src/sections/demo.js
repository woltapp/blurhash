import { encode, decode } from 'blurhash';

const blurhashElement = document.getElementById('demo-blurhash');
const canvas = document.getElementById('demo-canvas');
const originalCanvas = document.getElementById('original-canvas');
const fileInput = document.getElementById('file-upload');
const componentXElement = document.getElementById('component-x');
const componentYElement = document.getElementById('component-y');
const predefined = document.querySelector('.predefined');

const predefinedHashes = [
  'LLHLk~ae2ek8pdo0aeR*%fkCMxn%',
  'LGFFaWYk^6#M@-5c,1J5@@or[j6o',
  'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
  'LKN]Rv%2Tw=w]~RBVZRi};RPxuwH',
];

let currentImage = null;
let removeRetryListener = null;

function render() {
  const blurhash = blurhashElement.textContent;
  if (blurhash) {
    const pixels = decode(blurhash, 32, 32);
    if (pixels) {
      blurhashElement.classList.remove('error');
      const ctx = canvas.getContext('2d');

      const imageData = new ImageData(pixels, 32, 32);
      ctx.putImageData(imageData, 0, 0);
    } else {
      blurhashElement.classList.add('error');
    }
  }
}

function clamp(n) {
  return isNaN(n) ? 1 : Math.min(9, Math.max(1, n));
}

function isImageReady(img) {
  return img && img.complete && img.naturalWidth > 0;
}

function drawImage(img) {
  const ctx = originalCanvas.getContext('2d');
  ctx.drawImage(img, 0, 0, originalCanvas.width, originalCanvas.height);
}

function renderPredefinedHash(index) {
  const hash = predefinedHashes[index];
  if (hash) {
    blurhashElement.textContent = hash;
    render();
  }
}

function retryOnUserInput() {
  if (removeRetryListener) {
    removeRetryListener();
  }

  const retry = () => {
    removeRetryListener();
    renderBlurhash();
  };

  document.addEventListener('pointerdown', retry, true);
  document.addEventListener('keydown', retry, true);
  removeRetryListener = () => {
    document.removeEventListener('pointerdown', retry, true);
    document.removeEventListener('keydown', retry, true);
    removeRetryListener = null;
  };
}

function renderSelectedFile() {
  const file = fileInput.files[0];
  if (file) {
    const img = new Image();
    originalCanvas.classList.add('visible');
    img.onload = function () {
      currentImage = img;
      URL.revokeObjectURL(img.src);
      renderBlurhash();
      retryOnUserInput();
    };
    img.src = URL.createObjectURL(file);
  }
}

function renderBlurhash() {
  if (!isImageReady(currentImage)) {
    return;
  }

  drawImage(currentImage);

  const ctx = originalCanvas.getContext('2d');
  const componentX = clamp(+componentXElement.value);
  const componentY = clamp(+componentYElement.value);

  const imageData = ctx.getImageData(0, 0, originalCanvas.width, originalCanvas.height);
  const blurhash = encode(
    imageData.data,
    imageData.width,
    imageData.height,
    componentX,
    componentY,
  );
  blurhashElement.textContent = blurhash;
  render();
}

function renderSelectedImage() {
  console.log('renderSelectedImage');
  const selectedInput = document.querySelector('.predefined input:checked');
  const selectedImage = selectedInput.nextElementSibling;
  originalCanvas.classList.remove('visible');
  fileInput.value = '';
  currentImage = selectedImage;

  if (isImageReady(selectedImage)) {
    renderBlurhash();
  } else {
    renderPredefinedHash(+selectedInput.value);
    selectedImage.addEventListener(
      'load',
      () => {
        if (currentImage === selectedImage) {
          drawImage(selectedImage);
        }
      },
      { once: true },
    );
  }
}

function init() {
  const selectedInput = document.querySelector('.predefined input:checked');
  const selectedImage = selectedInput.nextElementSibling;
  currentImage = selectedImage;
  if (isImageReady(selectedImage)) {
    drawImage(selectedImage);
  } else {
    selectedImage.addEventListener(
      'load',
      () => {
        if (currentImage === selectedImage) {
          drawImage(selectedImage);
        }
      },
      { once: true },
    );
  }
  renderPredefinedHash(+selectedInput.value);
}

blurhashElement.addEventListener('change', render);
blurhashElement.addEventListener('keyup', render);
fileInput.addEventListener('change', renderSelectedFile);
componentXElement.addEventListener('keyup', renderBlurhash);
componentYElement.addEventListener('keyup', renderBlurhash);
predefined.addEventListener('change', renderSelectedImage);
originalCanvas.addEventListener('click', renderSelectedImage);

export default function () {
  init();
}
