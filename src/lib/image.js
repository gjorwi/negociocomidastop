const MAX_DATA_URL_LENGTH = 700_000;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

const attempts = [
  { maxSide: 1200, quality: 0.85 },
  { maxSide: 1000, quality: 0.76 },
  { maxSide: 900, quality: 0.66 },
  { maxSide: 800, quality: 0.56 },
  { maxSide: 640, quality: 0.5 },
];

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen. Usa otra foto."));
    };
    image.src = url;
  });
}

export async function compressImage(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Selecciona un archivo de imagen.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(
      `La imagen pesa ${formatSize(file.size)}. El máximo permitido es 25 MB; usa una foto más liviana.`,
    );
  }

  const image = await loadImage(file);

  for (const { maxSide, quality } of attempts) {
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("El navegador no pudo procesar la imagen. Intenta con otra foto.");
    }

    // Fondo blanco: evita que los PNG con transparencia se vean en negro al
    // convertirse a JPEG.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let dataUrl = "";
    try {
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    } catch {
      throw new Error("No se pudo procesar la imagen. Intenta con otra foto.");
    }
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
  }

  throw new Error(
    `La imagen sigue siendo muy pesada después de comprimirla (${formatSize(
      file.size,
    )}). Usa una foto más pequeña o vuelve a guardarla en JPG.`,
  );
}
