
export interface ProcessedImages {
  analysisImage: string; // 1024px version
  thumbnail: string;     // 150px version
  imageHash: string;     // SHA-256 hash
  metadata: {
    originalSize: number;
    compressedSize: number;
    reduction: number;
  }
}

/**
 * Standardizes base64 image strings for display.
 */
export const getImgSrc = (img?: string | null): string | undefined => {
  if (!img) return undefined;
  return img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`;
};

/**
 * Calculates size of base64 string in KB
 */
export const getBase64Size = (base64Str: string): number => {
  const stringLength = base64Str.length - (base64Str.indexOf(',') + 1);
  return ((stringLength * 3) / 4) / 1024;
};

/**
 * Processes a raw image for storage, creating high-res and thumb versions.
 */
export const processImageForStorage = async (base64Str: string): Promise<ProcessedImages> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = async () => {
      const originalSize = getBase64Size(base64Str);
      
      // 1. Create Analysis Version (1024px)
      const analysisCanvas = document.createElement('canvas');
      let aWidth = img.width;
      let aHeight = img.height;
      const maxA = 1024;
      if (aWidth > maxA || aHeight > maxA) {
        if (aWidth > aHeight) {
          aHeight = Math.round((aHeight * maxA) / aWidth);
          aWidth = maxA;
        } else {
          aWidth = Math.round((aWidth * maxA) / aHeight);
          aHeight = maxA;
        }
      }
      analysisCanvas.width = aWidth;
      analysisCanvas.height = aHeight;
      const aCtx = analysisCanvas.getContext('2d');
      aCtx?.drawImage(img, 0, 0, aWidth, aHeight);
      const analysisImage = analysisCanvas.toDataURL('image/jpeg', 0.8);

      // 2. Create Thumbnail (150px)
      const thumbCanvas = document.createElement('canvas');
      const maxT = 150;
      let tWidth = img.width;
      let tHeight = img.height;
      if (tWidth > tHeight) {
        tHeight = Math.round((tHeight * maxT) / tWidth);
        tWidth = maxT;
      } else {
        tWidth = Math.round((tWidth * maxT) / tHeight);
        tHeight = maxT;
      }
      thumbCanvas.width = tWidth;
      thumbCanvas.height = tHeight;
      const tCtx = thumbCanvas.getContext('2d');
      tCtx?.drawImage(img, 0, 0, tWidth, tHeight);
      const thumbnail = thumbCanvas.toDataURL('image/jpeg', 0.6);

      // 3. Generate Hash for deduplication
      const encoder = new TextEncoder();
      const data = encoder.encode(base64Str);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const imageHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

      const compressedSize = getBase64Size(analysisImage);

      resolve({
        analysisImage,
        thumbnail,
        imageHash,
        metadata: {
          originalSize,
          compressedSize,
          reduction: Math.round((1 - compressedSize / originalSize) * 100)
        }
      });
    };
    img.onerror = (err) => reject(err);
  });
};
