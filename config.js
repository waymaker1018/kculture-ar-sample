// Site settings. Change BASE_URL to the address where this folder is published
// (it must be HTTPS for the phone camera to work). The QR codes point to
// BASE_URL + 'ar.html?id=001'. Leave empty to use the current page's folder.
window.AR_CONFIG = {
  BASE_URL: '',
  BRAND_KO: 'K-컬처 AR 카드',
  BRAND_EN: 'K-Culture AR Cards',
  // Shared style so all 100 images look like one set.
  IMAGE_STYLE:
    'cute but detailed illustration for a collectible card, single centered subject, ' +
    'rich textures and patterns, vibrant colors, high contrast, clean soft cream background, ' +
    'square 1:1, no text, no letters, no watermark, no logo, original artwork',
  // Image tools. {subject} and {style} are filled in per card.
  IMAGE_TOOLS: {
    gpt: {
      ko: '챗GPT', color: '#10a37f',
      template:
        'Create a square (1:1) illustration for a collectible card.\n' +
        'Subject: {subject}.\n' +
        'Style: {style}.\n' +
        'If I attached a reference image, match its art style, line weight and color palette exactly.',
    },
    gemini: {
      ko: '제미나이', color: '#4b7bec',
      template:
        'Generate an image. Aspect ratio 1:1 (square).\n' +
        'Subject: {subject}.\n' +
        'Style: {style}.\n' +
        'If a reference image is attached, keep the same art style, line weight and color palette.',
    },
  },
};

window.buildPrompt = function (card, tool) {
  const c = window.AR_CONFIG;
  return c.IMAGE_TOOLS[tool].template.replace('{subject}', card.subject).replace('{style}', c.IMAGE_STYLE);
};
