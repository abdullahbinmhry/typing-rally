export const difficultyNames = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };

const passages = {
  ar: {
    easy: {
      openings: [
        "أضاء المصباح في الممر.",
        "ربطت حذائي قبل الخروج.",
        "وقف الحارس عند الباب.",
        "وضعت الرسالة في الدرج.",
        "قطفت أختي وردة صغيرة.",
        "وصلنا إلى السوق مبكرا.",
        "ترك القط أثره على الرمل.",
        "جلس جدي قرب النافذة."
      ],
      endings: [
        "كانت البداية جميلة.",
        "مرت ساعة بهدوء.",
        "عاد الجميع إلى البيت.",
        "غدا نبدأ من جديد.",
        "ابتسمنا حين انتهى العمل."
      ]
    },
    medium: {
      openings: [
        "أغلقنا نافذة المختبر بعدما هبت الرياح، ثم عدنا إلى ترتيب الأدوات قبل وصول المجموعة التالية.",
        "أشار السائق إلى طريق مختصر، لكننا اخترنا الشارع الرئيسي لأن اللوحات فيه أوضح.",
        "طلبت المعلمة من الطلاب تلخيص القصة في فقرة قصيرة تذكر الحدث والشخصية الرئيسية.",
        "وضعت الأخت أكواب الشاي على الصينية، وفتحت الباب عندما سمعت خطوات الضيوف.",
        "راجع الفريق قائمة الكتب التي وصلت إلى المكتبة، ثم سجل رقم كل نسخة في الدفتر.",
        "حسبنا المسافة بين المحطتين باستخدام الخريطة، فوجدنا أن الطريق أطول مما توقعنا.",
        "جمع أحمد صور الحي القديمة، وسأل السكان عن المباني التي تغيرت خلال السنوات الماضية.",
        "قبل انتهاء الورشة، جربنا جميع الخطوات مرة أخرى وتأكدنا من أن التعليمات واضحة."
      ],
      endings: [
        "استفدنا من الملاحظات عند التخطيط للمرة التالية.",
        "بقيت بعض التفاصيل بحاجة إلى مراجعة.",
        "أخذت التجربة وقتا أطول بقليل مما حسبناه.",
        "اتفقنا على تسجيل ما تعلمناه قبل أن نغادر.",
        "وفي نهاية اليوم، شارك كل منا رأيه في التجربة."
      ]
    },
    hard: {
      openings: [
        "عندما أُعيدت قراءة المحضر، لاحظت مسؤولة الفريق أن الرقم 18.75 نُقل إلى العمود الخطأ؛ فطلبت مراجعة الصفوف المتبقية قبل الساعة 11:45.",
        "تعتمد المقارنة على سؤال دقيق: هل تغيّر الأداء بسبب زيادة الوقت، أم بسبب اختلاف المهمة؟ الإجابة الأولى احتاجت إلى مثال، والثانية احتاجت إلى قياس.",
        "يبدأ ضبط التجربة بتوثيق الظروف المحيطة (الزمن، والأجهزة، وترتيب المحاولات)؛ إذ يمكن لتغيير واحد غير محسوب أن يؤثر في النتيجة النهائية.",
        "استوقفني التفاوت بين القراءتين: الأولى 7.08، والثانية 7.80؛ لذلك عدت إلى البيانات الخام، وقارنت الملاحظات بندا بندا قبل اعتماد المتوسط.",
        "سأل المنسق: \"هل نبدأ الساعة 08:30 أم نؤجل إلى 09:15؟\" ثم سجّل اعتراضين؛ أحدهما يتعلق بضيق الوقت، والآخر يتصل بتوافر الأجهزة.",
        "حين وصلت الرسالة المرفقة، قرأت عنوانها مرتين؛ فالفرق بين \"تعديل مؤقت\" و\"إجراء نهائي\" يغيّر ما ينبغي أن يفعله الفريق في الخطوة التالية.",
        "راجع الطالب خطواته (المسودة الأولى، والتجربة المكررة، والنتيجة الأخيرة)؛ فتبيّن أن استبدال الفاصلة العشرية أربك القراءة، رغم صحة العمليات الحسابية.",
        "اجتمع المشاركون بعد الظهر لمناقشة أربعة اقتراحات؛ ورغم اتفاقهم على الهدف، اختلفوا في الآلية: هل يُعتمد الحل الأسرع أم يُمنح الفريق وقتا للتجربة؟"
      ],
      endings: [
        "في النسخة المعتمدة، أُرفق كل رقم بوحدته ومصدره؛ وظلت الملاحظات المؤقتة بين قوسين حتى تنتهي مراجعتها.",
        "قبل اعتماد النتيجة، سألنا سؤالين متتابعين: ما الذي يمكن إثباته؟ وما التفاصيل التي ما زالت تحتاج إلى تحقق؟",
        "وأُضيف في الخاتمة تنبيه واضح: \"راجع الأرقام وعلامات الترقيم قبل الإرسال\"؛ فالمعنى قد يتغيّر بفاصلة واحدة.",
        "استغرقت المراجعة الإضافية 17 دقيقة؛ وفي الساعة 12:05، حُفظت نسخة العمل (للمراجعة) وأُرسلت النسخة المعتمدة.",
        "استبعد الفريق 3 افتراضات من أصل 11 بعد أن واجه سؤالا مباشرا: أي استنتاج يمكن إعادة اختباره بالأدوات نفسها؟"
      ]
    }
  },
  en: {
    easy: {
      openings: [
        "The lamp lit the hall.",
        "I tied my shoes.",
        "The letter was on the desk.",
        "A dog ran across the yard.",
        "She bought a red apple.",
        "We stood near the gate.",
        "I left my coat by the door.",
        "The train crossed the bridge."
      ],
      endings: [
        "We went home soon.",
        "The room felt warm.",
        "No one spoke for a while.",
        "We laughed about it later.",
        "I will try again tomorrow."
      ]
    },
    medium: {
      openings: [
        "The teacher asked us to write a short account of the visit and explain one thing we learned.",
        "We checked the notice board before walking across the campus to find the new classroom.",
        "The students sorted the books by subject and recorded which copies needed a new label.",
        "I copied the address into my notebook so I could find the building without using my phone.",
        "By the time the rain stopped, the volunteers had moved the tables into the main hall.",
        "We chose the longer route because the signs were clearer and there was less traffic on that road.",
        "During the break, I compared my outline with a classmate and noticed a missing example.",
        "The group checked its final slide twice to make sure the figures matched the original report."
      ],
      endings: [
        "We kept the notes to use the following week.",
        "There were still a few details to review.",
        "The task took a little longer than expected.",
        "Everyone agreed to write down what they had learned.",
        "The discussion gave us a clearer plan for our next meeting."
      ]
    },
    hard: {
      openings: [
        "At 07:45, the coordinator reviewed the three submissions (draft, revision, and final); two contained a measurement of 18.75, but only one cited its source.",
        "The instructor posed an awkward question: \"Would the conclusion still hold if the sample were smaller?\" The team had evidence for one assumption, but several others remained untested.",
        "After comparing the first reading (7.08) with the second (7.80), the analyst checked the source data; an incorrectly placed decimal point had changed the interpretation.",
        "The committee considered four proposals; although everyone agreed on the objective, they disagreed on the method: choose the quickest option, or repeat the experiment?",
        "We set the deadline at 16:30 and recorded two exceptions in the report; the earlier draft listed 16:03, a minor transposition with a surprisingly large effect.",
        "Before submitting the summary, the researcher checked whether terms such as \"approximate\" and \"provisional\" were justified; a precise number is useless without clear evidence.",
        "In the revised plan, each measurement had three fields (time, units, and source); the reviewer rejected 4 out of 19 entries because the reasoning was incomplete.",
        "The supervisor identified two discrepancies: the percentage fell from 67.5 to 62.5, and a missing parenthesis made the follow-up note difficult to interpret."
      ],
      endings: [
        "The final note asked whether another team could reproduce the result using the same instructions, equipment, and time limits.",
        "At 12:05, we saved the annotated copy (for review) and sent a short summary; the remaining questions were listed in order.",
        "Before leaving, we asked two questions: what can the evidence support, and which details must be verified independently?",
        "After 17 minutes of cross-checking, the team attached its sources and marked three unresolved assumptions in the appendix.",
        "The closing instruction was explicit: \"Check the figures and punctuation again\"; a single misplaced character could change the meaning."
      ]
    }
  }
};

export function availableTexts(language, difficulty, usedPassages) {
  const { openings, endings } = passages[language][difficulty];
  const used = new Set(usedPassages);
  return endings.flatMap(ending => openings.map(opening => opening + ' ' + ending))
    .filter(passage => !used.has(passage));
}

const extraEndings = {
  ar: {
    easy: ['كان الوقت مبكرا.', 'ابتسمت بهدوء.', 'جلست قرب النافذة.', 'كان المكان هادئا.', 'عدت إلى البيت.', 'شربت كوبا من الماء.', 'ودعت أصدقائي.'],
    medium: ['أضفنا ملاحظة جديدة قبل أن ننصرف.', 'تعلمت من التجربة شيئا أستطيع استخدامه غدا.', 'تبادلنا الآراء حتى اتفقنا على الفكرة الأقرب.', 'في النهاية، وجدنا وقتا لمراجعة التفاصيل.', 'أعدنا المحاولة بعد استراحة قصيرة.', 'أجلنا بقية العمل إلى صباح اليوم التالي.', 'سألت زميلي عما يمكننا تحسينه في المرة القادمة.'],
    hard: ['خصص الفريق 20 دقيقة لمراجعة الأرقام، ثم اعتمد النتيجة في التقرير.', 'وقبل إرسال النسخة، أعدنا التحقق من التعريفات والأمثلة وعلامات الترقيم.', 'كان المطلوب محددا: مثالان واضحان، وشرح لا يتجاوز 100 كلمة.', 'تضمنت الملاحظات ثلاث نقاط؛ أبرزها الدقة، وترتيب الأفكار، ووضوح الخاتمة.', 'ماذا يحدث إذا تغير أحد الشروط؟ سجلنا الإجابة لنقارنها بنتيجة التجربة التالية.', 'أغلقنا الملف الساعة 11:30 بعد حفظ نسختين (إحداهما للمراجعة).', 'كتبنا الملاحظات بالترتيب، ثم أشرنا إلى الأمثلة التي تحتاج إلى شرح إضافي.']
  },
  en: {
    easy: ['It was still early.', 'I smiled again.', 'We sat together.', 'The room was quiet.', 'I went back home.', 'I drank some water.', 'We said goodbye.'],
    medium: ['We added one more note before leaving.', 'I learned something I could use again tomorrow.', 'After a brief discussion, we agreed on the best idea.', 'In the end, there was enough time to check the details.', 'We tried again after a short break.', 'The rest could wait until the following morning.', 'I asked my classmate what we could improve next time.'],
    hard: ['We took 20 minutes to check the figures before adding them to the report.', 'Before sending the final copy, we reviewed examples, definitions, and punctuation.', 'The instruction was precise: add two examples and keep the explanation under 100 words.', 'Three details stood out: accuracy, the order of the ideas, and a clear conclusion.', 'What happens if one condition changes? We recorded the answer for the next comparison.', 'We saved two copies (one for review) and closed the file at 11:30.', 'We listed the comments in order and marked the examples that needed further explanation.']
  }
};

export function nextText(language, difficulty, usedPassages) {
  const key = 'typing-rally-texts-' + language + '-' + difficulty;
  let recent = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) recent = saved;
  } catch {}
  const { openings } = passages[language][difficulty];
  const used = new Set(usedPassages);
  const more = extraEndings[language][difficulty].flatMap(ending =>
    openings.map(opening => opening + ' ' + ending));
  const available = [...availableTexts(language, difficulty, usedPassages), ...more.filter(text => !used.has(text))];
  const previous = new Set(recent);
  const fresh = available.filter(text => !previous.has(text));
  const pool = fresh.length ? fresh : available;
  if (!pool.length) return null;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem(key, JSON.stringify([...recent.slice(-55), chosen])); } catch {}
  return chosen;
}
