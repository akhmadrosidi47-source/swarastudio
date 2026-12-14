export interface FemaleVoiceCharacter {
  id: string;
  name: string;
  role: string;
  traits: string[];
  description: string;
  bestFor: string;
  voiceName: string;
  fallbackVoiceName: 'Kore' | 'Zephyr';
  voiceDesignPrompt: string;
  sampleLineByLang: Record<string, string>;
}

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  englishName: string;
  sampleScript: string;
}

export interface SpeakingStyleOption {
  id: string;
  label: string;
  shortDesc: string;
  englishInstruction: string;
}

export interface TempoPreset {
  value: number;
  label: string;
  shortDesc: string;
}

export const FEMALE_VOICES: FemaleVoiceCharacter[] = [
  {
    id: 'alya',
    name: 'Alya',
    role: 'Penyiar & Profesional',
    traits: ['Tegas', 'Jernih', 'Berwibawa'],
    description:
      'Vokal wanita dewasa dengan artikulasi presisi, intonasi seimbang, dan kejelasan tingkat siaran.',
    bestFor: 'Berita, presentasi bisnis, modul e-learning',
    voiceName: 'Kore',
    fallbackVoiceName: 'Kore',
    voiceDesignPrompt:
      'Adult female voice, crisp studio diction, poised, clear, authoritative yet approachable broadcast tone.',
    sampleLineByLang: {
      'id-ID':
        'Halo, saya Alya. Selamat datang di ringkasan berita dan analisis utama hari ini.',
      'en-US':
        'Hello, I am Alya. Welcome to today’s executive briefing and headline summary.',
      'en-GB':
        'Good afternoon, I am Alya. Here is your concise briefing for today.',
    },
  },
  {
    id: 'nadia',
    name: 'Nadia',
    role: 'Host & Komersial',
    traits: ['Cerah', 'Ramah', 'Energik'],
    description:
      'Suara wanita muda yang hangat, ekspresif, dan penuh antusiasme positif yang terasa akrab.',
    bestFor: 'Iklan produk, konten media sosial, sapaan interaktif',
    voiceName: 'Zephyr',
    fallbackVoiceName: 'Zephyr',
    voiceDesignPrompt:
      'Bright, upbeat young adult female voice with a warm smile in her tone, lively cadence, friendly and engaging.',
    sampleLineByLang: {
      'id-ID':
        'Hai semuanya! Saya Nadia, siap menemani cerita dan ide kreatifmu hari ini.',
      'en-US':
        'Hey there! I am Nadia, excited to bring your creative stories to life today.',
      'en-GB':
        'Hello everyone! I am Nadia, delighted to share something special with you today.',
    },
  },
  {
    id: 'sari',
    name: 'Sari',
    role: 'Narator & Puitis',
    traits: ['Lembut', 'Hangat', 'Mengalir'],
    description:
      'Karakter vokal menenangkan dengan napas alami dan kehangatan emosional yang mendalam.',
    bestFor: 'Buku audio, podcast santai, panduan relaksasi',
    voiceName: 'Aoede',
    fallbackVoiceName: 'Kore',
    voiceDesignPrompt:
      'Warm, soothing, gentle female narrator voice with natural breath, soft resonance, intimate and empathetic storytelling tone.',
    sampleLineByLang: {
      'id-ID':
        'Tarik napas perlahan. Saya Sari, mari kita dengarkan kisah senja yang tenang ini.',
      'en-US':
        'Take a gentle breath. I am Sari, and tonight I will read a quiet story for you.',
      'en-GB':
        'Breathe deeply and settle in. I am Sari, guiding you through tonight’s chapter.',
    },
  },
  {
    id: 'rania',
    name: 'Rania',
    role: 'Kreatif & Dinamis',
    traits: ['Muda', 'Segar', 'Ekspresif'],
    description:
      'Nada suara ringan, lincah, dan penuh rasa ingin tahu yang mudah menarik perhatian pendengar.',
    bestFor: 'Video edukasi, animasi, asisten digital ramah',
    voiceName: 'Leda',
    fallbackVoiceName: 'Zephyr',
    voiceDesignPrompt:
      'Youthful, light, sparkling female voice, expressive pitch variations, nimble and curious conversational rhythm.',
    sampleLineByLang: {
      'id-ID':
        'Wah, keren banget! Aku Rania, yuk kita jelajahi hal baru yang seru bareng-bareng!',
      'en-US':
        'Oh, that sounds amazing! I am Rania, let’s explore something fun together!',
      'en-GB':
        'Brilliant! I am Rania, ready to dive into something wonderfully creative!',
    },
  },
  {
    id: 'kirana',
    name: 'Kirana',
    role: 'Sinematik & Elegan',
    traits: ['Matang', 'Halus', 'Dramatis'],
    description:
      'Suara wanita berkarakter dalam dengan resonansi rendah yang anggun, berkelas, dan dramatis.',
    bestFor: 'Trailer film, dokumenter sejarah, narasi merek mewah',
    voiceName: 'Despina',
    fallbackVoiceName: 'Kore',
    voiceDesignPrompt:
      'Mature, velvety, refined female voice with rich low-mid resonance, composed, cinematic and deeply dramatic gravitas.',
    sampleLineByLang: {
      'id-ID':
        'Di balik setiap jejak waktu, selalu ada kisah yang menunggu untuk diceritakan. Saya Kirana.',
      'en-US':
        'Behind every quiet horizon lies a story waiting to be heard. I am Kirana.',
      'en-GB':
        'Beneath the surface of every memory, a timeless story endures. I am Kirana.',
    },
  },
];

export const LANGUAGES: LanguageOption[] = [
  {
    code: 'id-ID',
    label: 'Bahasa Indonesia',
    nativeLabel: 'Indonesia',
    englishName: 'Indonesian',
    sampleScript:
      'Selamat datang di SwaraStudio. Dengan teknologi suara AI terbaru, setiap kata yang Anda tulis kini dapat dihidupkan dalam karakter vokal yang alami, penuh emosi, dan siap digunakan untuk berbagai karya audio profesional.',
  },
  {
    code: 'en-US',
    label: 'Inggris (Amerika)',
    nativeLabel: 'English (US)',
    englishName: 'American English',
    sampleScript:
      'Welcome to SwaraStudio. Every sentence you write can now be transformed into natural, expressive speech tailored for podcasts, documentaries, and global storytelling.',
  },
  {
    code: 'en-GB',
    label: 'Inggris (Inggris)',
    nativeLabel: 'English (UK)',
    englishName: 'British English',
    sampleScript:
      'Good evening and welcome. Notice how subtle shifts in pacing and vocal warmth can completely reshape the atmosphere of a spoken narrative.',
  },
  {
    code: 'ms-MY',
    label: 'Bahasa Melayu',
    nativeLabel: 'Bahasa Melayu',
    englishName: 'Malay',
    sampleScript:
      'Selamat sejahtera dan selamat datang ke SwaraStudio. Kini anda boleh menghasilkan suara latar yang jelas, merdu, dan profesional dalam pelbagai gaya penceritaan.',
  },
  {
    code: 'ja-JP',
    label: 'Bahasa Jepang',
    nativeLabel: '日本語',
    englishName: 'Japanese',
    sampleScript:
      'こんにちは、SwaraStudioへようこそ。自然な抑揚と心地よいテンポで、あなたの物語に命を吹き込みます。',
  },
  {
    code: 'ko-KR',
    label: 'Bahasa Korea',
    nativeLabel: '한국어',
    englishName: 'Korean',
    sampleScript:
      '안녕하세요, SwaraStudio에 오신 것을 환영합니다. 자연스러운 목소리와 섬세한 감정 표현으로 완성도 높은 오디오를 만들어 보세요.',
  },
  {
    code: 'ar-SA',
    label: 'Bahasa Arab',
    nativeLabel: 'العربية',
    englishName: 'Arabic',
    sampleScript:
      'مرحبًا بكم في استوديو سوارا. يمكنكم الآن تحويل النصوص المكتوبة إلى صوت بشري طبيعي وواضح بلمسة احترافية.',
  },
  {
    code: 'zh-CN',
    label: 'Mandarin',
    nativeLabel: '中文 (普通话)',
    englishName: 'Mandarin Chinese',
    sampleScript:
      '欢迎来到 SwaraStudio。只需输入文字，即可生成自然流畅、富有情感表现力的专业女声配音。',
  },
  {
    code: 'fr-FR',
    label: 'Bahasa Prancis',
    nativeLabel: 'Français',
    englishName: 'French',
    sampleScript:
      'Bienvenue sur SwaraStudio. Transformez vos textes en voix naturelles et nuancées, adaptées à chaque récit et chaque rythme.',
  },
  {
    code: 'es-ES',
    label: 'Bahasa Spanyol',
    nativeLabel: 'Español',
    englishName: 'Spanish',
    sampleScript:
      'Bienvenido a SwaraStudio. Convierte tus palabras en narraciones expresivas con control preciso del estilo y el ritmo de la voz.',
  },
  {
    code: 'de-DE',
    label: 'Bahasa Jerman',
    nativeLabel: 'Deutsch',
    englishName: 'German',
    sampleScript:
      'Willkommen bei SwaraStudio. Verwandeln Sie geschriebene Texte in lebendige, präzise artikulierte Sprachaufnahmen.',
  },
];

export const SPEAKING_STYLES: SpeakingStyleOption[] = [
  {
    id: 'natural',
    label: 'Alami & Percakapan',
    shortDesc: 'Santai, mengalir seperti obrolan sehari-hari',
    englishInstruction:
      'Natural, relaxed, authentic conversational delivery with organic micro-pauses.',
  },
  {
    id: 'news',
    label: 'Berita & Profesional',
    shortDesc: 'Tegas, objektif, intonasi siaran formal',
    englishInstruction:
      'Crisp, objective, authoritative news anchor and corporate presentation delivery.',
  },
  {
    id: 'storytelling',
    label: 'Bercerita & Hangat',
    shortDesc: 'Naratif lembut, cocok untuk audiobook dan dongeng',
    englishInstruction:
      'Warm, evocative, immersive audiobook storytelling with rich emotional phrasing.',
  },
  {
    id: 'enthusiastic',
    label: 'Antusias & Promosi',
    shortDesc: 'Ceria, berenergi tinggi untuk iklan dan kampanye',
    englishInstruction:
      'Upbeat, energetic, persuasive commercial host delivery with bright vocal lift.',
  },
  {
    id: 'calm',
    label: 'Tenang & Meditatif',
    shortDesc: 'Lembut, pelan, memberi rasa damai dan nyaman',
    englishInstruction:
      'Soft-spoken, soothing, tranquil meditative guidance with gentle breath and calm pacing.',
  },
  {
    id: 'instructional',
    label: 'Tegas & Edukatif',
    shortDesc: 'Jelas, terstruktur untuk tutorial dan pelatihan',
    englishInstruction:
      'Clear, articulate, patient instructional educator tone emphasizing key terms cleanly.',
  },
  {
    id: 'dramatic',
    label: 'Ekspresif & Sinematik',
    shortDesc: 'Mendalam, penuh penekanan untuk trailer dan drama',
    englishInstruction:
      'Cinematic, deeply expressive dramatic narration with deliberate gravity and dynamic contrast.',
  },
];

export const TEMPO_PRESETS: TempoPreset[] = [
  { value: 0.75, label: '0.75×', shortDesc: 'Sangat Lambat' },
  { value: 0.9, label: '0.90×', shortDesc: 'Santai' },
  { value: 1.0, label: '1.00×', shortDesc: 'Normal' },
  { value: 1.15, label: '1.15×', shortDesc: 'Cepat' },
  { value: 1.3, label: '1.30×', shortDesc: 'Ekspresif' },
];

export function describeTempoForPrompt(tempo: number): string {
  if (tempo <= 0.78) {
    return 'Very slow, unhurried, deliberate pacing with extended pauses between phrases (~0.75x speed).';
  }
  if (tempo <= 0.94) {
    return 'Slightly unhurried, relaxed, gentle pacing (~0.9x speed).';
  }
  if (tempo <= 1.06) {
    return 'Balanced, natural standard conversational tempo (1.0x normal speed).';
  }
  if (tempo <= 1.22) {
    return 'Brisk, lively, energetic speaking tempo with crisp transitions (~1.15x speed).';
  }
  return 'Fast-paced, dynamic, rapid delivery while keeping articulation sharp and intelligible (~1.3x speed).';
}
