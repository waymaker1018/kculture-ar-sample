// Sample build: cards 001 and 100 only.
window.CATEGORIES = {
  "place": {
    "ko": "건축·명소",
    "en": "Places",
    "color": "#2f6fb5",
    "accent": "#9cc6f0"
  },
  "food": {
    "ko": "음식",
    "en": "Food",
    "color": "#d0482f",
    "accent": "#f6b6a6"
  },
  "fashion": {
    "ko": "패션·의복",
    "en": "Fashion",
    "color": "#b03a86",
    "accent": "#eeb0d6"
  },
  "people": {
    "ko": "사람",
    "en": "People",
    "color": "#2f8f5b",
    "accent": "#a8dfc0"
  },
  "culture": {
    "ko": "문화·놀이",
    "en": "Culture",
    "color": "#c98a12",
    "accent": "#f5d68c"
  }
};
window.CARDS = [
  {
    "id": "001",
    "cat": "place",
    "ko": "경복궁",
    "en": "Gyeongbokgung Palace",
    "rom": "Gyeongbokgung",
    "emoji": "🏯",
    "desc": "조선 왕조의 으뜸 궁궐로, 1395년에 지어졌어요.",
    "descEn": "The main royal palace of the Joseon Dynasty, built in 1395.",
    "note": ""
  },
  {
    "id": "100",
    "cat": "culture",
    "ko": "거북선",
    "en": "Turtle Ship",
    "rom": "Geobukseon",
    "emoji": "🐢",
    "desc": "이순신 장군이 이끈 철갑 덮개의 배예요.",
    "descEn": "The armored ship led by Admiral Yi Sun-sin.",
    "note": ""
  }
];
window.getCard = (id) => window.CARDS.find((c) => c.id === String(id).padStart(3, "0"));
