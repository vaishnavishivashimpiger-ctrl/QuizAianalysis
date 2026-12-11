const { env } = require('../config/env');
const ApiError = require('../utils/apiError');
const { validateGeneratedQuestions } = require('../utils/validators');

const resolveProvider = () => {
  if (env.aiProvider && env.aiProvider !== 'auto') {
    return env.aiProvider.toLowerCase();
  }
  if (env.aiApiKey.startsWith('AIza')) return 'gemini';
  if (env.aiApiKey.startsWith('sk-')) return 'openai';
  return 'gemini';
};

const extractJsonFromText = (rawText) => {
  const cleaned = String(rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  let start = -1;
  let end = -1;

  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    start = firstBracket;
    end = cleaned.lastIndexOf(']');
  } else if (firstBrace !== -1) {
    start = firstBrace;
    end = cleaned.lastIndexOf('}');
  }

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('AI response did not contain valid JSON.');
  }

  return JSON.parse(cleaned.slice(start, end + 1));
};

const callLLM = async (systemPrompt, userPrompt) => {
  if (!env.isAiConfigured) {
    throw new ApiError(503, 'AI_API_KEY is not configured.');
  }

  const provider = resolveProvider();

  if (provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.aiApiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new ApiError(502, `OpenAI API error (${response.status}): ${errBody.slice(0, 200)}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new ApiError(502, 'Empty response from OpenAI API.');
    return extractJsonFromText(content);
  }

  // Google Gemini REST API
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    env.aiApiKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new ApiError(502, `Gemini API error (${response.status}): ${errBody.slice(0, 200)}`);
  }

  const data = await response.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new ApiError(502, 'Empty response from Gemini API.');
  return extractJsonFromText(content);
};

// ---------------- Grounded Extractive Fallback (only when AI_API_KEY not set in dev/tests) ----------------

const STOPWORDS = new Set([
  'which', 'their', 'there', 'these', 'those', 'about', 'after', 'before', 'where', 'while',
  'being', 'under', 'between', 'through', 'during', 'using', 'based', 'called', 'known',
  'system', 'process', 'example', 'within', 'without', 'other', 'first', 'second', 'should',
  'would', 'could', 'because', 'therefore', 'however', 'although', 'provides', 'includes',
]);

const splitSentences = (text) => {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30 && s.length <= 320 && /[a-zA-Z]{4,}/.test(s));
};

const extractKeywords = (text) => {
  const counts = new Map();
  const words = String(text || '').match(/\b[A-Za-z][A-Za-z0-9\-]{3,}\b/g) || [];
  for (const w of words) {
    const lower = w.toLowerCase();
    if (STOPWORDS.has(lower)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);
};

const extractDefinitionsFromSentences = (sentences, defaultTopic) => {
  const definitions = [];
  const defPattern = /^([A-Z][A-Za-z0-9\s\-]{2,40}?)\s+(?:is|are|refers to|means|represents|denotes)\s+(.{15,200})$/i;

  for (const sentence of sentences) {
    const match = sentence.match(defPattern);
    if (match) {
      definitions.push({
        term: match[1].trim(),
        definition: sentence,
        chapter: defaultTopic,
      });
    }
    if (definitions.length >= 10) break;
  }
  return definitions;
};

const buildExtractiveAnalysis = ({ text, sections, fileName }) => {
  const safeSections = sections && sections.length > 0 ? sections : [{ title: fileName, text }];
  const allSentences = splitSentences(text);
  const keywords = extractKeywords(text);

  const chapters = safeSections.slice(0, 10).map((sec) => {
    const secSentences = splitSentences(sec.text);
    const keyPoints = secSentences.slice(0, 4);
    const summary = secSentences.slice(0, 2).join(' ') || sec.text.slice(0, 240);
    return {
      title: sec.title,
      summary,
      keyPoints: keyPoints.length ? keyPoints : [sec.text.slice(0, 160)],
      contentSnippet: sec.text.slice(0, 600),
    };
  });

  const topics = chapters.map((c) => c.title).filter(Boolean);
  const definitions = extractDefinitionsFromSentences(allSentences, topics[0] || 'General');
  const concepts = keywords.slice(0, 8).map((kw, idx) => {
    const matchingSentence =
      allSentences.find((s) => s.toLowerCase().includes(kw.toLowerCase())) ||
      `Key concept discussed in ${topics[idx % Math.max(topics.length, 1)] || 'the document'}.`;
    return {
      name: kw,
      description: matchingSentence,
      chapter: topics[idx % Math.max(topics.length, 1)] || 'General',
    };
  });

  const flashcards = [];
  for (const def of definitions.slice(0, 6)) {
    flashcards.push({
      front: `What is ${def.term}?`,
      back: def.definition,
      topic: def.chapter,
    });
  }
  for (const concept of concepts) {
    if (flashcards.length >= 10) break;
    if (!flashcards.some((f) => f.front.includes(concept.name))) {
      flashcards.push({
        front: `Explain the role of "${concept.name}" in ${concept.chapter}.`,
        back: concept.description,
        topic: concept.chapter,
      });
    }
  }

  return {
    summary: allSentences.slice(0, 3).join(' ') || text.slice(0, 400),
    chapters,
    topics: topics.length ? topics : ['General'],
    concepts,
    definitions,
    keyPoints: allSentences.slice(0, 8),
    flashcards,
    analyzedAt: new Date(),
  };
};

const pickKeyTermInSentence = (sentence, globalKeywords) => {
  const words = sentence.match(/\b[A-Za-z][A-Za-z0-9\-]{4,}\b/g) || [];
  const candidate = words.find((w) => !STOPWORDS.has(w.toLowerCase()));
  if (candidate) return candidate;
  return globalKeywords[0] || words[0] || 'concept';
};

const buildExtractiveQuizQuestions = ({ pdfDoc, selectedTopics, questionCount, difficulty, questionType }) => {
  const chapters = pdfDoc.analysis?.chapters || [];
  const filteredChapters =
    selectedTopics && selectedTopics.length > 0
      ? chapters.filter((c) => selectedTopics.includes(c.title))
      : chapters;

  const sourceBlocks =
    filteredChapters.length > 0
      ? filteredChapters.map((c) => ({
          topic: c.title,
          text: `${c.summary} ${(c.keyPoints || []).join(' ')} ${c.contentSnippet || ''}`,
        }))
      : [{ topic: selectedTopics?.[0] || 'General', text: pdfDoc.extractedText || '' }];

  const pool = [];
  for (const block of sourceBlocks) {
    const sentences = splitSentences(block.text);
    for (const s of sentences) {
      pool.push({ topic: block.topic, sentence: s });
    }
  }

  if (pool.length === 0) {
    const fallbackSentences = splitSentences(pdfDoc.extractedText || '');
    for (const s of fallbackSentences) {
      pool.push({ topic: selectedTopics?.[0] || 'General', sentence: s });
    }
  }

  const globalKeywords = extractKeywords(pdfDoc.extractedText || '');
  const generated = [];

  for (let i = 0; i < questionCount; i += 1) {
    const item = pool[i % Math.max(pool.length, 1)];
    if (!item) break;

    const sentence = item.sentence;
    const topic = item.topic || 'General';
    const targetTerm = pickKeyTermInSentence(sentence, globalKeywords);
    const blanked = sentence.replace(new RegExp(`\\b${targetTerm}\\b`, 'i'), '_____');

    if (questionType === 'mcq') {
      const distractors = globalKeywords
        .filter((kw) => kw.toLowerCase() !== targetTerm.toLowerCase())
        .slice(0, 20);
      const chosenDistractors = [];
      for (let d = 0; d < distractors.length && chosenDistractors.length < 3; d += 1) {
        const pick = distractors[(i * 3 + d) % distractors.length];
        if (!chosenDistractors.some((x) => x.toLowerCase() === pick.toLowerCase())) {
          chosenDistractors.push(pick);
        }
      }
      while (chosenDistractors.length < 3) {
        chosenDistractors.push(`Variant ${chosenDistractors.length + 1}`);
      }

      const options = [targetTerm, ...chosenDistractors];
      // Deterministic rotation so correct answer isn't always index 0
      const shift = i % 4;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];

      const promptPrefix =
        difficulty === 'Hard'
          ? `According to "${topic}", which term best completes the statement:`
          : `Based on "${topic}", fill in the blank:`;

      generated.push({
        question: `${promptPrefix} "${blanked}"`,
        type: 'mcq',
        options: rotated,
        correctAnswer: targetTerm,
        explanation: `Directly stated in ${topic}: "${sentence}"`,
        topic,
        chapter: topic,
      });
    } else if (questionType === 'true_false') {
      const makeFalse = i % 2 === 1 && globalKeywords.length > 2;
      let statement = sentence;
      let answer = 'True';
      if (makeFalse) {
        const replacement = globalKeywords.find((k) => k.toLowerCase() !== targetTerm.toLowerCase());
        if (replacement) {
          statement = sentence.replace(new RegExp(`\\b${targetTerm}\\b`, 'i'), replacement);
          answer = 'False';
        }
      }
      generated.push({
        question: `True or False (${topic}): ${statement}`,
        type: 'true_false',
        options: ['True', 'False'],
        correctAnswer: answer,
        explanation: `From ${topic}: "${sentence}"`,
        topic,
        chapter: topic,
      });
    } else if (questionType === 'fill_blank') {
      generated.push({
        question: `Complete the statement from ${topic}: ${blanked}`,
        type: 'fill_blank',
        options: [],
        correctAnswer: targetTerm,
        explanation: `Exact statement in ${topic}: "${sentence}"`,
        topic,
        chapter: topic,
      });
    } else {
      generated.push({
        question: `Briefly explain the key concept involving "${targetTerm}" as covered in ${topic}.`,
        type: 'short_answer',
        options: [],
        correctAnswer: sentence,
        explanation: `Reference from ${topic}: "${sentence}"`,
        topic,
        chapter: topic,
      });
    }
  }

  return validateGeneratedQuestions(generated, questionType);
};

// ---------------- Public AI Service Methods ----------------

const analyzePdfContent = async ({ text, sections, fileName }) => {
  if (!env.isAiConfigured) {
    if (!env.allowLocalAiFallback) {
      throw new ApiError(503, 'AI_API_KEY is required to analyze PDF content.');
    }
    return {
      analysis: buildExtractiveAnalysis({ text, sections, fileName }),
      aiMode: 'extractive_grounded',
    };
  }

  const truncatedText = text.slice(0, 28000);
  const systemPrompt =
    'You are an expert academic analyst. Extract structured study material ONLY from the provided PDF text. Never invent facts outside the document. Respond strictly with valid JSON.';

  const userPrompt = `Analyze the following PDF document titled "${fileName}".
Return a JSON object with exact keys:
{
  "summary": "2-4 sentence overall summary",
  "chapters": [
    {
      "title": "Chapter or section title",
      "summary": "Short chapter summary",
      "keyPoints": ["point 1", "point 2"],
      "contentSnippet": "brief excerpt or synthesis from that chapter"
    }
  ],
  "topics": ["Topic 1", "Topic 2"],
  "concepts": [{"name": "Concept", "description": "Explanation from PDF", "chapter": "Chapter title"}],
  "definitions": [{"term": "Term", "definition": "Definition from PDF", "chapter": "Chapter title"}],
  "keyPoints": ["Key takeaway 1", "Key takeaway 2"],
  "flashcards": [{"front": "Question/Term", "back": "Concise answer from PDF", "topic": "Chapter/Topic"}]
}

PDF Text:
"""
${truncatedText}
"""`;

  try {
    const parsed = await callLLM(systemPrompt, userPrompt);
    const chapters = Array.isArray(parsed.chapters) && parsed.chapters.length > 0
      ? parsed.chapters.map((c) => ({
          title: String(c.title || 'Section').trim(),
          summary: String(c.summary || '').trim(),
          keyPoints: Array.isArray(c.keyPoints) ? c.keyPoints.map(String) : [],
          contentSnippet: String(c.contentSnippet || '').trim(),
        }))
      : buildExtractiveAnalysis({ text, sections, fileName }).chapters;

    const topics = Array.isArray(parsed.topics) && parsed.topics.length > 0
      ? parsed.topics.map(String)
      : chapters.map((c) => c.title);

    return {
      analysis: {
        summary: String(parsed.summary || '').trim(),
        chapters,
        topics,
        concepts: Array.isArray(parsed.concepts) ? parsed.concepts : [],
        definitions: Array.isArray(parsed.definitions) ? parsed.definitions : [],
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.map(String) : [],
        flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
        analyzedAt: new Date(),
      },
      aiMode: resolveProvider(),
    };
  } catch (err) {
    if (env.allowLocalAiFallback) {
      console.warn('AI analysis failed, falling back to grounded extraction:', err.message);
      return {
        analysis: buildExtractiveAnalysis({ text, sections, fileName }),
        aiMode: 'extractive_grounded',
      };
    }
    throw err;
  }
};

const generateQuizQuestions = async ({
  pdfDoc,
  selectedTopics,
  questionCount,
  difficulty,
  questionType,
}) => {
  if (!env.isAiConfigured) {
    if (!env.allowLocalAiFallback) {
      throw new ApiError(503, 'AI_API_KEY is required to generate quizzes.');
    }
    return {
      questions: buildExtractiveQuizQuestions({
        pdfDoc,
        selectedTopics,
        questionCount,
        difficulty,
        questionType,
      }),
      aiMode: 'extractive_grounded',
    };
  }

  const chapters = pdfDoc.analysis?.chapters || [];
  const matchingChapters =
    selectedTopics && selectedTopics.length > 0
      ? chapters.filter((c) => selectedTopics.includes(c.title))
      : chapters;

  const focusedContext = matchingChapters.length
    ? matchingChapters
        .map((c) => `## ${c.title}\n${c.summary}\n${(c.keyPoints || []).join('\n')}\n${c.contentSnippet || ''}`)
        .join('\n\n')
    : '';

  const contextText = `${focusedContext}\n\nFull Document Excerpt:\n${pdfDoc.extractedText}`.slice(0, 28000);

  const typeInstructions = {
    mcq: 'Multiple Choice Questions ("type": "mcq") with EXACTLY 4 distinct options in "options", and "correctAnswer" matching one of the 4 options verbatim.',
    true_false: 'True or False ("type": "true_false") with "options": ["True", "False"], and "correctAnswer" either "True" or "False".',
    fill_blank: 'Fill in the blanks ("type": "fill_blank") containing "_____" in the question, "options": [], and concise "correctAnswer".',
    short_answer: 'Short answer ("type": "short_answer") with "options": [], and a clear model "correctAnswer".',
  };

  const systemPrompt =
    'You are an educational assessment generator. Generate questions strictly and exclusively from the provided PDF study material. Never generate off-topic or external trivia. Respond ONLY with valid JSON.';

  const userPrompt = `Generate exactly ${questionCount} questions of difficulty "${difficulty}" and question format:
${typeInstructions[questionType]}

Focus topics/chapters: ${selectedTopics?.length ? selectedTopics.join(', ') : 'All topics in document'}

Return a JSON object:
{
  "questions": [
    {
      "question": "Question text",
      "type": "${questionType}",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact correct answer",
      "explanation": "Clear explanation citing the PDF content",
      "topic": "Source topic name",
      "chapter": "Source chapter name"
    }
  ]
}

Source PDF Content:
"""
${contextText}
"""`;

  try {
    const parsed = await callLLM(systemPrompt, userPrompt);
    const rawList = Array.isArray(parsed) ? parsed : parsed.questions;
    let validated = validateGeneratedQuestions(rawList, questionType);

    if (validated.length < questionCount && env.allowLocalAiFallback) {
      const needed = questionCount - validated.length;
      const supplemental = buildExtractiveQuizQuestions({
        pdfDoc,
        selectedTopics,
        questionCount: needed,
        difficulty,
        questionType,
      });
      validated = [...validated, ...supplemental].slice(0, questionCount);
    }

    if (validated.length === 0) {
      throw new ApiError(502, 'AI output failed validation. Please try generating again.');
    }

    return {
      questions: validated.slice(0, questionCount),
      aiMode: resolveProvider(),
    };
  } catch (err) {
    if (env.allowLocalAiFallback) {
      console.warn('AI quiz generation failed, using grounded extractive fallback:', err.message);
      return {
        questions: buildExtractiveQuizQuestions({
          pdfDoc,
          selectedTopics,
          questionCount,
          difficulty,
          questionType,
        }),
        aiMode: 'extractive_grounded',
      };
    }
    throw err;
  }
};

const generateRevisionPlanWithAI = async ({ weakTopics, strongTopics, documents }) => {
  const recommendedChapters = weakTopics.map((t) => t.topic);
  const fallbackPlan = () => ({
    weakTopics,
    strongTopics,
    recommendedChapters,
    recommendations: weakTopics.map((wt, idx) => ({
      title: `Revise ${wt.topic}`,
      chapter: wt.topic,
      priority: wt.accuracy < 45 ? 'High' : 'Medium',
      reason: `Current accuracy is ${wt.accuracy}% across ${wt.attemptsCount} question(s).`,
      estimatedMinutes: wt.accuracy < 45 ? 30 : 20,
      studySteps: [
        `Re-read the summary and key points for "${wt.topic}" in PDF Analysis.`,
        `Review flashcards related to "${wt.topic}".`,
        `Take a focused 10-question practice quiz on "${wt.topic}".`,
      ],
    })),
    aiSummary:
      weakTopics.length > 0
        ? `Focus on ${weakTopics.map((w) => w.topic).slice(0, 3).join(', ')} first to lift your overall accuracy.`
        : 'Great consistency! Keep practicing mixed-difficulty quizzes to retain mastery.',
  });

  if (!env.isAiConfigured || weakTopics.length === 0) {
    return fallbackPlan();
  }

  try {
    const docTitles = (documents || []).map((d) => d.originalName).join(', ');
    const parsed = await callLLM(
      'You are an academic study coach. Return valid JSON only.',
      `Create a concise revision plan for a student studying: ${docTitles}.
Weak topics: ${JSON.stringify(weakTopics)}
Strong topics: ${JSON.stringify(strongTopics)}
Return JSON:
{
  "aiSummary": "2 sentence personalized study summary",
  "recommendedChapters": ["Topic 1"],
  "recommendations": [
    {
      "title": "Actionable study task",
      "chapter": "Topic name",
      "priority": "High|Medium|Low",
      "reason": "Why this matters",
      "estimatedMinutes": 25,
      "studySteps": ["Step 1", "Step 2", "Step 3"]
    }
  ]
}`
    );

    return {
      weakTopics,
      strongTopics,
      recommendedChapters: Array.isArray(parsed.recommendedChapters)
        ? parsed.recommendedChapters
        : recommendedChapters,
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations
        : fallbackPlan().recommendations,
      aiSummary: String(parsed.aiSummary || fallbackPlan().aiSummary),
    };
  } catch {
    return fallbackPlan();
  }
};

module.exports = {
  analyzePdfContent,
  generateQuizQuestions,
  generateRevisionPlanWithAI,
};
