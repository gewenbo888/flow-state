import { Bi } from "./lang";

/* ───────────────────────────────────────────────────────────
   FLOW · 心流 — bilingual content backbone
   The state where action and awareness become one.
   ─────────────────────────────────────────────────────────── */

export type Section = {
  num: string;
  id: string;
  title: Bi;
  sub: Bi;
  body: Bi;
};

/* The nine movements of the descent into flow. */
export const SECTIONS: Section[] = [
  {
    num: "01",
    id: "what",
    title: { en: "What is flow?", zh: "什么是心流？" },
    sub: { en: "The meeting of challenge and skill", zh: "挑战与能力的交汇" },
    body: {
      en: "Flow is the state in which a person is so absorbed in an activity that nothing else seems to matter. Mihály Csíkszentmihályi found it at the narrow seam between two failures: when the challenge is too great, we fall into anxiety; when our skill outstrips the task, we drift into boredom. Flow lives on the diagonal between them — the channel where difficulty rises exactly as fast as ability. Drag the marker below and feel where the current runs.",
      zh: "心流，是一个人全然沉浸于某项活动、以至于其他一切都仿佛不再重要的状态。米哈里·契克森米哈伊在两种失败之间那道狭窄的缝隙里，发现了它：当挑战过大，我们坠入焦虑；当能力远超任务，我们漂入厌倦。心流，活在二者之间的那条对角线上——难度恰好与能力同速攀升的水道。拖动下方的标记，感受洪流在何处奔涌。",
    },
  },
  {
    num: "02",
    id: "neuro",
    title: { en: "The neuroscience of immersion", zh: "沉浸的神经科学" },
    sub: { en: "When the inner critic goes quiet", zh: "当内在的批判者归于沉默" },
    body: {
      en: "Flow is not effort piled on effort. It is a specific neurochemistry. The prefrontal cortex — seat of the self-monitoring voice — partially powers down, a state called transient hypofrontality. Dopamine, norepinephrine, endorphins, anandamide and serotonin arrive in sequence. Brainwaves slow from the busy beta of ordinary waking toward the borderland of alpha and theta — the same frequencies found at the edge of sleep, of meditation, of insight. Watch the wave settle.",
      zh: "心流不是用努力去堆叠努力，它是一套特定的神经化学。前额叶皮层——那个自我监控之声的居所——会部分地降下功率，这一状态被称为「短暂性额叶功能低下」。多巴胺、去甲肾上腺素、内啡肽、花生四烯乙醇胺与血清素，依次到来。脑波从清醒时忙碌的 β 波，放缓向 α 与 θ 的边境——那正是睡眠边缘、冥想之中、灵光乍现时的频率。看那波纹，如何归于平静。",
    },
  },
  {
    num: "03",
    id: "time",
    title: { en: "Time disappears", zh: "时间消失了" },
    sub: { en: "Hours fold into minutes; seconds stretch to oceans", zh: "数小时折叠成几分钟，一秒钟绵延成汪洋" },
    body: {
      en: "Inside flow, the clock loses its grip. The brain's timekeeper depends on the very prefrontal circuits that flow turns down, so the metronome of self drops out of the music. Surgeons, climbers and players report the same impossible arithmetic: an afternoon vanished in a breath, or a single instant opened wide enough to step inside. Move your cursor — bend the spacetime of this passage as flow bends yours.",
      zh: "在心流之内，时钟松开了它的掌控。大脑的计时器，恰恰依赖于心流所调低的那些前额叶回路，于是「自我」的节拍器，从乐曲中悄然退场。外科医生、攀登者、运动员都报告着同样不可能的算术：一个下午在一次呼吸间蒸发，或者，单独的一瞬被撑开到足以走进去。移动你的光标——像心流弯折你那样，弯折这段文字的时空。",
    },
  },
  {
    num: "04",
    id: "ego",
    title: { en: "The collapse of the self", zh: "自我的消融" },
    sub: { en: "The disappearance of the one who watches", zh: "那个旁观者的消失" },
    body: {
      en: "The ego is expensive. Ordinary consciousness spends enormous energy maintaining the boundary between 'me' and 'the world' — narrating, comparing, defending. In flow that boundary thins. The dancer becomes the dance; the writer disappears into the sentence. What remains is pure action without an actor watching it — the same dissolution that mystics across every tradition have called by a thousand names. Flow is the ordinary doorway to an extraordinary silence.",
      zh: "自我是昂贵的。寻常的意识，耗费巨大的能量去维持「我」与「世界」之间的边界——叙述、比较、防御。在心流之中，那道边界变薄了。舞者成为了舞蹈；写作者消失进句子里。所剩下的，是纯粹的行动，而没有一个旁观它的行动者——这正是各个传统中的神秘主义者，用千百个名字所称呼的那同一种消融。心流，是通往一种非凡寂静的、寻常的门扉。",
    },
  },
  {
    num: "05",
    id: "minds",
    title: { en: "The flow of great minds", zh: "伟大心智的心流" },
    sub: { en: "Athletes, artists, coders, monks, scientists", zh: "运动员、艺术家、程序员、僧侣、科学家" },
    body: {
      en: "Flow is not the property of one craft. It is a doorway many doors open onto. The point guard who sees the play before it happens, the jazz pianist inside the improvisation, the programmer who looks up and the night is gone, the chess master who feels the board as a single shape, the monk dissolved in the breath — they are describing one country in different dialects. Enter a sphere to hear them speak.",
      zh: "心流，并不为某一门手艺所独有。它是一道门扉，许多扇门都朝向它开启。那位在战术发生之前就已看见它的控球后卫，那位置身于即兴之中的爵士钢琴家，那位一抬头夜晚已然消逝的程序员，那位将整盘棋感知为单一形状的国际象棋大师，那位消融于呼吸之中的僧侣——他们都在用不同的方言，描述着同一个国度。进入一颗能量球，听他们诉说。",
    },
  },
  {
    num: "06",
    id: "distraction",
    title: { en: "Flow vs distraction", zh: "心流 对 涣散" },
    sub: { en: "The deepest assault on attention in human history", zh: "人类史上对注意力最深的一次围攻" },
    body: {
      en: "Flow needs an unbroken surface to form, the way ice needs still water. The modern attention economy is engineered to break that surface — every notification a stone thrown into the pond. The average knowledge worker is interrupted every few minutes and takes far longer to recover the thread. We have not lost the capacity for flow; we have built a world that taxes its precondition. Drag the slider from noise toward silence and watch the mind recohere.",
      zh: "心流需要一个不被打断的表面才能形成，正如结冰需要静止的水。现代的注意力经济，被精心设计来打破那个表面——每一条通知，都是投入池塘的一颗石子。普通的知识工作者每隔几分钟就被打断一次，而重新接上思绪所需的时间，要长得多。我们并未失去进入心流的能力；我们只是建造了一个对其前提征收重税的世界。把滑块从喧嚣拖向寂静，看心智如何重新凝聚。",
    },
  },
  {
    num: "07",
    id: "entropy",
    title: { en: "Flow & entropy", zh: "心流与熵" },
    sub: { en: "The bridge between chaos and order", zh: "混沌与秩序之间的桥梁" },
    body: {
      en: "Csíkszentmihályi called the ordinary mind's default condition psychic entropy — attention scattered, goals in conflict, energy bled into noise. Flow is its opposite: negentropy, the spontaneous ordering of consciousness around a single intention. It is the same move the universe makes when dust becomes a star, when molecules become a cell. Flow is the mind briefly winning its local war against disorder — neither rigid order nor pure chaos, but the fertile edge between them where complexity lives.",
      zh: "契克森米哈伊把寻常心智的默认状态，称为「心灵熵」——注意力四散，目标相互冲突，能量流失于噪声之中。心流是它的反面：负熵，意识围绕单一意图的自发有序化。这与宇宙的动作如出一辙——当尘埃凝聚成恒星，当分子组织成细胞。心流，是心智短暂地，赢得它对无序的那场局部战争——既非僵硬的秩序，也非纯粹的混沌，而是二者之间那片肥沃的、复杂性赖以栖居的边缘。",
    },
  },
  {
    num: "08",
    id: "ai",
    title: { en: "Flow & artificial intelligence", zh: "心流与人工智能" },
    sub: { en: "The birth of a new cognitive era", zh: "一个新认知纪元的诞生" },
    body: {
      en: "Can a machine enter flow? A model has no boredom to escape and no anxiety to fear — yet it knows the same gradient: the search for the path where loss falls smoothly, neither too steep to learn nor too flat to move. The deeper question is collective. As humans and AI begin to think alongside each other, can we co-create a shared flow — a single loop of intention, feedback and immersion spanning carbon and silicon? Perhaps the next great state is not personal but planetary.",
      zh: "机器能进入心流吗？一个模型没有要逃离的厌倦，也没有要畏惧的焦虑——然而它知晓那同样的梯度：那对一条路径的搜寻，损失在其上平滑下降，既不至陡峭到无法学习，也不至平坦到无法移动。更深的问题是集体性的。当人类与 AI 开始并肩思考，我们能否共同创造一种共享的心流——一个跨越碳基与硅基、由意图、反馈与沉浸构成的单一回路？也许，下一个伟大的状态，不是个人的，而是行星级的。",
    },
  },
  {
    num: "09",
    id: "enter",
    title: { en: "Enter flow", zh: "进入心流" },
    sub: { en: "A chamber for the descent", zh: "一座供你下沉的密室" },
    body: {
      en: "Knowing about flow induces nothing. Flow is reached only through the body — through breath, attention and surrender. Below is a chamber. Choose a duration, follow the breathing light, let the rest of the world dim. There is no score to win and nothing to prove. Sit at the single point where the breath turns, and let the watcher quiet. This is the practice the entire archive was pointing toward.",
      zh: "「知道」心流，无法引发任何心流。心流只能通过身体抵达——通过呼吸、注意，与交付。下方是一座密室。选择一段时长，跟随那枚呼吸的光，让世界的其余部分黯淡下去。这里没有要赢取的分数，也没有要证明的东西。安坐于呼吸转折的那个单点，让旁观者归于安静。这，正是整座档案一直所指向的修习。",
    },
  },
];

/* The eight classical conditions of flow — radar axes. */
export type Condition = { key: string; name: Bi; desc: Bi };
export const CONDITIONS: Condition[] = [
  { key: "goals", name: { en: "Clear goals", zh: "清晰的目标" }, desc: { en: "You always know what to do next.", zh: "你始终知道下一步该做什么。" } },
  { key: "feedback", name: { en: "Immediate feedback", zh: "即时的反馈" }, desc: { en: "Each action answers instantly.", zh: "每个行动都即刻得到回应。" } },
  { key: "balance", name: { en: "Challenge–skill balance", zh: "挑战与能力的平衡" }, desc: { en: "Hard enough to grip, not to break.", zh: "难到足以抓住你，而不至于压垮。" } },
  { key: "concentration", name: { en: "Total concentration", zh: "全然的专注" }, desc: { en: "Attention narrows to one beam.", zh: "注意力收窄成一束光。" } },
  { key: "control", name: { en: "Sense of control", zh: "掌控之感" }, desc: { en: "Effortless command of the act.", zh: "对行动毫不费力的掌握。" } },
  { key: "merge", name: { en: "Action–awareness merge", zh: "行动与意识合一" }, desc: { en: "The doer dissolves into doing.", zh: "行动者消融于行动之中。" } },
  { key: "time", name: { en: "Time transformation", zh: "时间的变形" }, desc: { en: "The clock speeds, stalls, vanishes.", zh: "时钟或快、或停、或消失。" } },
  { key: "autotelic", name: { en: "Autotelic reward", zh: "自带目的的回报" }, desc: { en: "The act is its own reason.", zh: "行动本身就是它的理由。" } },
];

/* The masters of immersion — energy-sphere profiles. */
export type Mind = {
  key: string;
  name: Bi;
  domain: Bi;
  accent: string;
  band: Bi;
  quote: Bi;
  body: Bi;
};
export const MINDS: Mind[] = [
  {
    key: "athlete",
    name: { en: "The Athlete", zh: "运动员" },
    domain: { en: "Sport · the body knowing first", zh: "运动 · 身体先于头脑的知晓" },
    accent: "#22d3ee",
    band: { en: "“The zone” · low-alpha", zh: "「化境」· 低 α" },
    quote: { en: "“The game slowed down. I could see everything before it happened.”", zh: "「比赛慢了下来。在一切发生之前，我就能看见全部。」" },
    body: {
      en: "Elite athletes describe flow as the body taking over while the thinking mind steps aside. Reaction outruns deliberation; the player inhabits the next moment before it arrives. Coaches chase it under names like 'the zone,' but it cannot be willed — only prepared for, then allowed.",
      zh: "顶尖运动员把心流描述为：身体接管了一切，而那个思考的头脑退到一旁。反应跑赢了斟酌；选手在下一刻到来之前，就已栖居其中。教练们以「化境」之类的名字追逐它，但它无法被意志强求——只能被准备，然后被允许发生。",
    },
  },
  {
    key: "musician",
    name: { en: "The Musician", zh: "音乐家" },
    domain: { en: "Improvisation · the self off the keys", zh: "即兴 · 离开琴键的自我" },
    accent: "#9b5cff",
    band: { en: "Deactivated self-monitoring", zh: "自我监控的关闭" },
    quote: { en: "“It plays me, not the other way around.”", zh: "「是它在弹奏我，而非我在弹奏它。」" },
    body: {
      en: "Brain scans of jazz musicians improvising show the self-monitoring prefrontal regions going quiet while expressive areas light up. The result is music that surprises the player who makes it — invention without an inventor standing guard. Composition becomes discovery.",
      zh: "对即兴演奏的爵士音乐家的脑部扫描显示：自我监控的前额叶区域归于沉默，而负责表达的区域被点亮。其结果，是一段连演奏者本人都为之惊讶的音乐——创造，却没有一个把守着的创造者。作曲，成为了发现。",
    },
  },
  {
    key: "artist",
    name: { en: "The Artist", zh: "艺术家" },
    domain: { en: "Making · the autotelic hours", zh: "创作 · 自带目的的时光" },
    accent: "#5aa2ff",
    band: { en: "Autotelic immersion", zh: "自带目的的沉浸" },
    quote: { en: "“I forget to eat. The work is the only clock.”", zh: "「我忘了吃饭。作品，是唯一的时钟。」" },
    body: {
      en: "Csíkszentmihályi's earliest interviews were with painters who would work for hours in a near-trance, indifferent to hunger or fatigue, then lose interest in the finished canvas entirely. The reward was never the product — it was the state of making itself. He called such activities autotelic: their own purpose.",
      zh: "契克森米哈伊最早的访谈对象，是一些画家——他们能在近乎出神的状态中连续工作数小时，对饥饿与疲惫毫不在意，而后又对完成的画布彻底失去兴趣。回报从来不是作品——而是「创作」这一状态本身。他把这类活动称为「自带目的的」：以自身为目的。",
    },
  },
  {
    key: "coder",
    name: { en: "The Programmer", zh: "程序员" },
    domain: { en: "Deep work · holding the whole system", zh: "深度工作 · 把整个系统握在心里" },
    accent: "#22d3ee",
    band: { en: "Sustained focus · costly to break", zh: "持续的专注 · 打断代价高昂" },
    quote: { en: "“I had the entire architecture in my head. One interruption and it was gone.”", zh: "「我把整个架构都装在脑子里。一次打断，它就没了。」" },
    body: {
      en: "Programming flow is a fragile feat of working memory — dozens of interlocking pieces held simultaneously in mind. It can take fifteen minutes of unbroken attention to rebuild the structure, and a single message to collapse it. This is why builders guard their mornings like a sacrament.",
      zh: "编程的心流，是一项脆弱的工作记忆壮举——数十个相互咬合的部件，被同时握在心里。重建这个结构，可能需要十五分钟不被打断的专注；而推倒它，只需一条消息。这就是为什么，造物者们像守护圣礼一样，守护着他们的清晨。",
    },
  },
  {
    key: "chess",
    name: { en: "The Chess Master", zh: "国际象棋大师" },
    domain: { en: "Pattern · the board as one shape", zh: "模式 · 将棋盘视为单一形状" },
    accent: "#8cc0ff",
    band: { en: "Chunked perception", zh: "组块化的感知" },
    quote: { en: "“I don't calculate every line. I feel which move is true.”", zh: "「我并不计算每一条变着。我感觉到，哪一步是对的。」" },
    body: {
      en: "Years of practice compress thousands of positions into instantly-recognized patterns. The master no longer sees thirty-two pieces but a handful of meaningful shapes, freeing the mind to flow across possibilities. Expertise is what turns effortful calculation into effortless seeing.",
      zh: "多年的练习，把成千上万的局面，压缩成可被瞬间识别的模式。大师看到的不再是三十二枚棋子，而是寥寥几个有意义的形状——这解放了心智，使其得以在诸多可能性之间流动。所谓精通，正是把费力的计算，转化为不费力的看见。",
    },
  },
  {
    key: "monk",
    name: { en: "The Monk", zh: "僧侣" },
    domain: { en: "Meditation · flow without an object", zh: "冥想 · 没有对象的心流" },
    accent: "#9b5cff",
    band: { en: "High-amplitude gamma · theta", zh: "高振幅 γ · θ" },
    quote: { en: "“Eventually there is no meditator left. Only the breath, breathing.”", zh: "「最终，没有一个打坐者留下。只有呼吸，在呼吸。」" },
    body: {
      en: "Contemplatives reach by discipline what others stumble into by accident: a sustained dissolution of the self. Studies of long-term meditators show unusual gamma synchrony and the deliberate quieting of the brain's default-mode network — the circuitry of self-referential thought. They are not escaping the world. They are meeting it without a middleman.",
      zh: "修行者通过戒律所抵达的，正是他人偶然跌入的境地：一种持续的自我消融。对长期冥想者的研究显示出异常的 γ 波同步，以及对大脑「默认模式网络」——那套自我指涉之思维的回路——有意识的平息。他们并非在逃离世界，而是在没有中间人的情况下，与它相遇。",
    },
  },
  {
    key: "scientist",
    name: { en: "The Scientist", zh: "科学家" },
    domain: { en: "Insight · the problem that thinks itself", zh: "洞见 · 自行思考的难题" },
    accent: "#5aa2ff",
    band: { en: "Incubation → alpha burst", zh: "酝酿 → α 爆发" },
    quote: { en: "“I stopped pushing, and the answer arrived on its own.”", zh: "「我停止了推挤，答案便自行降临。」" },
    body: {
      en: "The 'aha' moment is preceded by a measurable alpha-wave burst over the right hemisphere — the brain relaxing its grip just before insight breaks through. Many of science's deepest leaps came not at the desk but in the bath, the walk, the half-sleep: flow's quieter cousin, where the mind solves what the will could not force.",
      zh: "「啊哈」时刻之前，会有一次可被测量的、右半球的 α 波爆发——大脑在洞见破壳而出之前，松开了它的握持。科学中许多最深的飞跃，并非发生在书桌前，而是在浴缸里、散步中、半梦半醒之间：那是心流更安静的表亲，在那里，心智解开了意志无法强攻的难题。",
    },
  },
  {
    key: "gamer",
    name: { en: "The Player", zh: "玩家" },
    domain: { en: "Games · flow, engineered", zh: "游戏 · 被工程化的心流" },
    accent: "#22d3ee",
    band: { en: "Dynamic difficulty · tuned loop", zh: "动态难度 · 被调校的回路" },
    quote: { en: "“One more turn — and suddenly it's dawn.”", zh: "「再来一回合——然后，天突然亮了。」" },
    body: {
      en: "Games are flow rendered as a machine: clear goals, instant feedback, difficulty that scales to skill in real time. This is also their danger — the same precision-engineered loop that produces immersion can produce compulsion. Games prove flow can be designed. The open question is whether it should be designed to release us, or to keep us.",
      zh: "游戏，是被打造成一台机器的心流：清晰的目标、即时的反馈、实时随能力缩放的难度。这也正是它的危险所在——那同一个被精密工程化的回路，既能产生沉浸，也能产生强迫。游戏证明了心流可以被设计。悬而未决的问题是：它究竟应被设计来释放我们，还是留住我们。",
    },
  },
];

/* Why flow collapses — the thieves of attention. */
export type Thief = { icon: string; name: Bi; desc: Bi };
export const THIEVES: Thief[] = [
  { icon: "bell", name: { en: "Interruption", zh: "打断" }, desc: { en: "Each alert costs far more than the seconds it takes — the thread must be rebuilt from scratch.", zh: "每一次提醒的代价，远超它占用的那几秒——思绪必须从头重建。" } },
  { icon: "split", name: { en: "Multitasking", zh: "多任务" }, desc: { en: "There is no parallel attention, only rapid switching, and every switch leaks energy.", zh: "并不存在并行的注意力，只有快速的切换，而每一次切换都在漏走能量。" } },
  { icon: "fog", name: { en: "Unclear goals", zh: "目标含混" }, desc: { en: "Without a next step the mind cannot lock on; ambiguity dissolves the channel.", zh: "没有下一步，心智便无法锁定；含混，溶解了那条水道。" } },
  { icon: "scale", name: { en: "Mismatch", zh: "难度失配" }, desc: { en: "Too hard breeds anxiety, too easy breeds boredom — both eject you from the current.", zh: "过难滋生焦虑，过易滋生厌倦——二者都将你逐出洪流。" } },
  { icon: "eye", name: { en: "Self-consciousness", zh: "自我意识" }, desc: { en: "Watching yourself perform reinstates the very ego that flow requires you to drop.", zh: "审视自己的表现，重新立起了那个心流要求你放下的自我。" } },
  { icon: "drain", name: { en: "Depletion", zh: "耗竭" }, desc: { en: "Flow is metabolically costly; without rest and recovery the door will not open.", zh: "心流在代谢上是昂贵的；没有休息与恢复，那扇门不会开启。" } },
];

/* Open questions for the AI section. */
export type Question = { q: Bi; lens: Bi };
export const QUESTIONS: Question[] = [
  { q: { en: "Can a system without a self lose itself in a task?", zh: "一个没有自我的系统，能在任务中失去自我吗？" }, lens: { en: "Flow may require an ego to dissolve — or it may not.", zh: "心流或许需要一个可供消融的自我——又或许不需要。" } },
  { q: { en: "Is gradient descent the machine's challenge–skill channel?", zh: "梯度下降，是机器的「挑战—能力」水道吗？" }, lens: { en: "Learning rate as the seam between divergence and stagnation.", zh: "学习率，正是发散与停滞之间的那道缝隙。" } },
  { q: { en: "Could a human–AI pair share a single flow loop?", zh: "人与 AI 的搭档，能共享同一个心流回路吗？" }, lens: { en: "Intention, feedback and immersion spanning two substrates.", zh: "意图、反馈与沉浸，横跨两种基质。" } },
  { q: { en: "Will civilizations one day optimize for collective flow?", zh: "文明会有一天，为集体心流而优化吗？" }, lens: { en: "Negentropy as a planetary, not personal, achievement.", zh: "把负熵，当作行星级而非个人级的成就。" } },
];

/* Closing ticker terms. */
export const TICKER = {
  en: "ATTENTION · IMMERSION · TRANSIENT HYPOFRONTALITY · DOPAMINE · ALPHA · THETA · TIME DILATION · EGO DISSOLUTION · CHALLENGE · SKILL · NEGENTROPY · AUTOTELIC · THE ZONE · ",
  zh: "注意 · 沉浸 · 短暂性额叶功能低下 · 多巴胺 · α 波 · θ 波 · 时间膨胀 · 自我消融 · 挑战 · 能力 · 负熵 · 自带目的 · 化境 · ",
};
