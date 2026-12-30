import { LessonVideoSpec } from '../types';
import { BOOK_SECTIONS } from './curriculum';

const PILOT_LESSONS: LessonVideoSpec[] = [
  {
    id: 'lesson-01-start-again',
    sectionId: 1,
    slug: 'how-to-start-again',
    isPilot: true,
    productionStatus: 'reviewed',
    format: 'documentary_lesson',
    title: {
      en: 'How to Start Again',
      vi: 'Bắt đầu Lại từ Đầu',
    },
    tagline: {
      en: 'Why clean water, thermal shelter, fire, and orientation come before every other invention.',
      vi: 'Vì sao nước sạch, nơi trú ẩn giữ nhiệt, lửa và định hướng đứng trước mọi phát minh khác.',
    },
    durationMinutes: 12,
    aspectImage: '/assets/civilization/lesson-start-again.jpg',
    // Strictly null until an authorized video file or verified external embed is published.
    video16x9Url: null,
    video9x16Url: null,
    narration: {
      en: 'If the power grid vanished tonight, your first engineering task would not be building an engine or printing a book. It would be stabilizing water, warmth, and orientation. Start by separating suspended mud and debris from water using layered gravel, sand, and charcoal. Remember: mechanical filtration clarifies water, yet boiling or verified disinfection is still needed to neutralize microscopic pathogens. Next, insulate your body from cold ground before blocking wind, because conduction drains heat far faster than still air. Finally, orient camp near higher ground with reliable sightlines to dawn and flowing water upstream of any waste.',
      vi: 'Nếu lưới điện ngừng hoạt động ngay tối nay, nhiệm vụ kỹ thuật đầu tiên không phải chế tạo động cơ hay in sách. Đó là ổn định nước sạch, giữ ấm và xác định phương hướng. Hãy bắt đầu bằng cách tách cặn bùn khỏi nước qua các lớp sỏi, cát và than hoạt tính. Lưu ý quan trọng: lọc cơ học giúp nước trong hơn, nhưng vẫn cần đun sôi hoặc khử trùng chuẩn để xử lý vi sinh vật gây bệnh. Tiếp theo, hãy cách nhiệt khỏi mặt đất lạnh trước khi chắn gió vì truyền nhiệt trực tiếp làm mất nhiệt nhanh hơn. Cuối cùng, chọn vị trí cao ráo, lấy nước ở thượng nguồn xa khu vực chất thải.',
    },
    subtitles: [
      {
        startSeconds: 0,
        endSeconds: 45,
        en: 'Welcome to Civilization Academy. Episode 1 examines how societies stabilize the first 72 hours.',
        vi: 'Chào mừng đến Học viện Văn minh. Tập 1 khám phá cách con người ổn định 72 giờ đầu tiên.',
      },
      {
        startSeconds: 45,
        endSeconds: 120,
        en: 'First priority: breathable air and protection from extreme heat, cold, or storms.',
        vi: 'Ưu tiên số một: không khí sạch và bảo vệ cơ thể trước nóng, lạnh hoặc bão tố.',
      },
      {
        startSeconds: 120,
        endSeconds: 240,
        en: 'Layered gravel, sand, and charcoal remove sediment—but disinfection eliminates hidden microbes.',
        vi: 'Các lớp sỏi, cát và than giúp loại bỏ cặn bẩn—nhưng khử trùng mới xử lý vi sinh vật ẩn.',
      },
      {
        startSeconds: 240,
        endSeconds: 390,
        en: 'Site selection matters: build above floodlines and keep waste strictly downstream of water intake.',
        vi: 'Chọn vị trí rất quan trọng: dựng nơi ở trên mực ngập và giữ chất thải ở hạ lưu nguồn nước.',
      },
      {
        startSeconds: 390,
        endSeconds: 540,
        en: 'Once water and shelter stabilize, attention can shift to long-term tools, food, and records.',
        vi: 'Khi nước và nơi trú ẩn ổn định, cộng đồng mới có thể tập trung vào công cụ, thực phẩm và tri thức.',
      },
    ],
    chapters: [
      { timeSeconds: 0, title: { en: 'Opening Question', vi: 'Câu hỏi Mở đầu' }, summary: { en: 'What comes before complex technology?', vi: 'Điều gì đứng trước công nghệ phức tạp?' } },
      { timeSeconds: 45, title: { en: 'The Rule of Threes', vi: 'Quy tắc Ba' }, summary: { en: 'Sequencing air, shelter, water, and food.', vi: 'Sắp xếp không khí, trú ẩn, nước và thức ăn.' } },
      { timeSeconds: 120, title: { en: 'Water Filtration vs Disinfection', vi: 'Lọc nước và Khử trùng' }, summary: { en: 'Why clarity alone is never proof of safety.', vi: 'Vì sao nước trong chưa hẳn là nước an toàn.' } },
      { timeSeconds: 240, title: { en: 'Shelter & Thermal Mass', vi: 'Trú ẩn và Khối nhiệt' }, summary: { en: 'Ground insulation and upstream siting.', vi: 'Cách nhiệt nền đất và chọn vị trí thượng nguồn.' } },
      { timeSeconds: 390, title: { en: 'Preparing to Rebuild', vi: 'Chuẩn bị Tái thiết' }, summary: { en: 'Linking survival basics to Level 2 craft.', vi: 'Kết nối sinh tồn cơ bản với Cấp độ 2.' } },
    ],
    sourceIds: ['src-who-water', 'src-usgs-water', 'src-practical-eng', 'src-hungry-minds'],
    relatedLessonIds: ['lesson-02-human-body', 'lesson-03-secret-plants'],
    quiz: [
      {
        id: 'q1-1',
        prompt: {
          en: 'Does passing muddy river water through sand and gravel alone make it safe to drink?',
          vi: 'Chỉ lọc nước sông đục qua cát và sỏi có đảm bảo nước an toàn để uống không?',
        },
        options: [
          { en: 'Yes, clear water is always sterile.', vi: 'Có, nước trong luôn vô trùng.' },
          { en: 'No—filtration removes sediment, but disinfection (such as rolling boil) is still needed.', vi: 'Không—lọc giúp loại cặn nhưng vẫn cần khử trùng (như đun sôi).' },
          { en: 'Only if poured slowly.', vi: 'Chỉ cần rót thật chậm.' },
        ],
        correctIndex: 1,
        explanation: {
          en: 'WHO water-safety guidelines stress combining turbidity reduction with microbial disinfection.',
          vi: 'Hướng dẫn nước sạch WHO nhấn mạnh kết hợp giảm độ đục với khử trùng vi sinh.',
        },
      },
      {
        id: 'q1-2',
        prompt: {
          en: 'Why should shelter insulation prioritize separating the body from bare ground?',
          vi: 'Vì sao cách nhiệt nơi trú ẩn cần ưu tiên ngăn tiếp xúc trực tiếp với mặt đất?',
        },
        options: [
          { en: 'Conduction draws body heat rapidly into cold soil or stone.', vi: 'Truyền nhiệt trực tiếp rút nhiệt cơ thể rất nhanh xuống đất lạnh.' },
          { en: 'Soil glows in the dark.', vi: 'Đất phát sáng trong đêm.' },
          { en: 'Ground insulation stops rain completely.', vi: 'Cách nhiệt đất giúp ngăn mưa hoàn toàn.' },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Solid earth conducts heat much faster than dry trapped air inside bedding or raised framing.',
          vi: 'Đất đá dẫn nhiệt nhanh hơn nhiều so với lớp không khí khô giữ trong lớp lót.',
        },
      },
    ],
    productionBrief: {
      objective: { en: 'Teach first-principles triage for clean water, shelter, and orientation.', vi: 'Giảng dạy nguyên lý ưu tiên về nước sạch, trú ẩn và định hướng.' },
      targetAudience: { en: 'Beginners, educators, and general bilingual learners.', vi: 'Người mới bắt đầu, giáo viên và học viên song ngữ.' },
      visualPlan: { en: 'Layered animated water-filter cross-section plus sunrise shelter diagram.', vi: 'Mặt cắt hoạt hình bộ lọc nước nhiều tầng kết hợp minh họa nơi trú ẩn.' },
      safetyOrAccuracyNotes: { en: 'Always disclose that mechanical filtration alone does not eliminate pathogens.', vi: 'Luôn nhấn mạnh lọc cơ học đơn thuần không diệt hết vi khuẩn.' },
      estimatedScenes: 8,
    },
  },
  {
    id: 'lesson-02-human-body',
    sectionId: 2,
    slug: 'human-body-natures-machine',
    isPilot: true,
    productionStatus: 'reviewed',
    format: 'animated_explanation',
    title: {
      en: "The Human Body: Nature's Machine",
      vi: 'Cơ thể Con người: Cỗ máy Tự nhiên',
    },
    tagline: {
      en: 'Explore circulation, gas exchange, homeostasis, and why hygiene transformed human longevity.',
      vi: 'Khám phá tuần hoàn, trao đổi khí, cân bằng nội môi và lý do vệ sinh thay đổi tuổi thọ nhân loại.',
    },
    durationMinutes: 14,
    aspectImage: '/assets/civilization/lesson-human-body.jpg',
    video16x9Url: null,
    video9x16Url: null,
    narration: {
      en: 'Every human carries an extraordinary self-regulating system inside a fragile frame. The heart pumps roughly five liters of blood each minute through branching vessels so cells receive oxygen and nutrients while carrying carbon dioxide back to the lungs. Together with kidneys, skin, and nervous signaling, these feedback loops preserve homeostasis—stable temperature, fluid balance, and pH. Historically, the single largest leap in community survival came not from rare procedures, but from understanding sanitation, handwashing, and germ theory. This lesson is strictly educational and never replaces licensed medical care.',
      vi: 'Mỗi con người mang trong mình một hệ thống tự điều hòa đáng kinh ngạc. Trái tim bơm khoảng năm lít máu mỗi phút qua mạng lưới mạch phân nhánh để cung cấp oxy và dưỡng chất cho tế bào, đồng thời đưa khí CO2 về phổi. Cùng với thận, da và hệ thần kinh, các vòng phản hồi này giữ cân bằng nội môi về thân nhiệt, dịch và độ pH. Trong lịch sử, bước nhảy vọt lớn nhất của tuổi thọ cộng đồng đến từ vệ sinh môi trường, rửa tay và thuyết mầm bệnh. Bài học này hoàn toàn mang tính giáo dục, không thay thế thăm khám y khoa chuyên môn.',
    },
    subtitles: [
      {
        startSeconds: 0,
        endSeconds: 60,
        en: 'Inside every person works a continuous hydraulic and chemical feedback network.',
        vi: 'Bên trong mỗi người là mạng lưới phản hồi thủy lực và hóa sinh hoạt động liên tục.',
      },
      {
        startSeconds: 60,
        endSeconds: 180,
        en: 'Lungs exchange oxygen and carbon dioxide across millions of microscopic alveoli.',
        vi: 'Phổi trao đổi oxy và khí CO2 qua hàng triệu phế nang siêu nhỏ.',
      },
      {
        startSeconds: 180,
        endSeconds: 320,
        en: 'Homeostasis stabilizes core temperature, hydration, and acid–base balance.',
        vi: 'Cân bằng nội môi giữ ổn định thân nhiệt, lượng nước và cân bằng axit–bazơ.',
      },
      {
        startSeconds: 320,
        endSeconds: 480,
        en: 'Clean water, soap, and vaccination drove dramatic declines in historic mortality.',
        vi: 'Nước sạch, xà phòng và vắc-xin đã giảm mạnh tỷ lệ tử vong trong lịch sử.',
      },
    ],
    chapters: [
      { timeSeconds: 0, title: { en: 'Body as a Living System', vi: 'Cơ thể là Hệ thống Sống' }, summary: { en: 'Overview of organ interdependence.', vi: 'Tổng quan sự phụ thuộc giữa các cơ quan.' } },
      { timeSeconds: 60, title: { en: 'Heart & Lung Coupling', vi: 'Liên kết Tim và Phổi' }, summary: { en: 'Oxygen delivery and carbon dioxide clearance.', vi: 'Cung cấp oxy và thải CO2.' } },
      { timeSeconds: 180, title: { en: 'Homeostasis Loops', vi: 'Vòng lặp Cân bằng Nội môi' }, summary: { en: 'Why negative feedback keeps systems safe.', vi: 'Vai trò phản hồi âm trong bảo vệ cơ thể.' } },
      { timeSeconds: 320, title: { en: 'Hygiene & Public Health', vi: 'Vệ sinh và Y tế Công cộng' }, summary: { en: 'Empirical evidence from sanitation history.', vi: 'Bằng chứng thực nghiệm từ lịch sử vệ sinh.' } },
    ],
    sourceIds: ['src-openstax-ap', 'src-who-water', 'src-owid', 'src-khan'],
    relatedLessonIds: ['lesson-01-start-again', 'lesson-03-secret-plants'],
    quiz: [
      {
        id: 'q2-1',
        prompt: {
          en: 'What is homeostasis?',
          vi: 'Cân bằng nội môi (homeostasis) là gì?',
        },
        options: [
          { en: 'Stopping all biological movement.', vi: 'Ngừng mọi hoạt động sinh học.' },
          { en: 'Dynamic regulation keeping internal conditions within healthy ranges.', vi: 'Cơ chế điều hòa động giữ môi trường bên trong ổn định.' },
          { en: 'A type of fossilized bone.', vi: 'Một dạng xương hóa thạch.' },
        ],
        correctIndex: 1,
        explanation: {
          en: 'OpenStax Anatomy & Physiology defines homeostasis as steady internal maintenance via feedback.',
          vi: 'Giáo trình OpenStax định nghĩa cân bằng nội môi là duy trì ổn định nội tại nhờ phản hồi.',
        },
      },
      {
        id: 'q2-2',
        prompt: {
          en: 'Which public measure historically produced the widest early gains in survival?',
          vi: 'Biện pháp cộng đồng nào trong lịch sử mang lại cải thiện tuổi thọ sớm và rộng rãi nhất?',
        },
        options: [
          { en: 'Clean water, sanitation, and hand hygiene.', vi: 'Nước sạch, vệ sinh môi trường và rửa tay.' },
          { en: 'Using decorative amulets.', vi: 'Đeo bùa chú trang trí.' },
          { en: 'Skipping sleep.', vi: 'Ngủ ít đi.' },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Epidemiological history documented by Our World in Data and WHO shows sanitation sharply reduces infectious spread.',
          vi: 'Dữ liệu dịch tễ từ Our World in Data và WHO cho thấy vệ sinh giảm mạnh bệnh truyền nhiễm.',
        },
      },
    ],
    productionBrief: {
      objective: { en: 'Explain circulation, respiration, homeostasis, and hygiene clearly without clinical claims.', vi: 'Giải thích rõ tuần hoàn, hô hấp, nội môi và vệ sinh mà không chẩn đoán y khoa.' },
      targetAudience: { en: 'Curious teens, adults, and bilingual science learners.', vi: 'Học sinh, người trưởng thành và người học khoa học song ngữ.' },
      visualPlan: { en: 'Gold blueprint animation of heart/lung flow with clean bilingual callouts.', vi: 'Hoạt hình bản vẽ vàng về dòng chảy tim–phổi kèm chú thích song ngữ.' },
      safetyOrAccuracyNotes: { en: 'Include clear non-diagnostic educational disclaimer in intro and end card.', vi: 'Ghi rõ miễn trừ giáo dục không thay thế chẩn đoán bác sĩ.' },
      estimatedScenes: 9,
    },
  },
  {
    id: 'lesson-03-secret-plants',
    sectionId: 3,
    slug: 'secret-life-of-plants',
    isPilot: true,
    productionStatus: 'reviewed',
    format: 'illustrated_infographic',
    title: {
      en: 'The Secret Life of Plants',
      vi: 'Đời sống Bí mật của Thực vật',
    },
    tagline: {
      en: 'Inside xylem, phloem, stomata, and sunlight-driven chemistry that feeds life on land.',
      vi: 'Bên trong mạch gỗ, mạch rây, khí khổng và phản ứng quang hợp nuôi sống đất liền.',
    },
    durationMinutes: 11,
    aspectImage: '/assets/civilization/lesson-secret-plants.jpg',
    video16x9Url: null,
    video9x16Url: null,
    narration: {
      en: 'Plants engineer chemistry silently without muscles or pumps. Deep roots absorb water and mineral ions from soil, pulled skyward through rigid xylem tubes by evaporation at leaf stomata—a process called transpiration pull. Meanwhile, chloroplasts inside green leaves harvest sunlight to combine carbon dioxide and water into glucose and oxygen. A second highway, phloem, distributes those dissolved sugars to growing roots, stems, and seeds. Respect botanical uncertainty: many wild plants look nearly identical while differing dramatically in toxicity, so never forage without expert verification.',
      vi: 'Thực vật vận hành hóa học âm thầm không cần cơ bắp hay máy bơm cơ khí. Bộ rễ sâu hấp thu nước và khoáng từ đất, được kéo thẳng lên qua hệ mạch gỗ nhờ sự thoát hơi nước tại khí khổng của lá. Trong khi đó, lục lạp hấp thụ ánh sáng Mặt Trời để kết hợp khí CO2 và nước thành đường glucose và khí oxy. Mạng đường thứ hai là mạch rây sẽ phân phối lượng đường ấy xuống rễ, thân và hạt. Hãy tôn trọng sự thận trọng thực vật học: nhiều loài cây hoang dã có vẻ ngoài giống nhau nhưng độc tính khác xa, vì vậy không bao giờ hái ăn khi chưa có chuyên gia xác minh.',
    },
    subtitles: [
      {
        startSeconds: 0,
        endSeconds: 55,
        en: 'Two parallel highways keep every tree and crop alive: xylem and phloem.',
        vi: 'Hai tuyến dẫn song song nuôi sống mọi cây xanh: mạch gỗ và mạch rây.',
      },
      {
        startSeconds: 55,
        endSeconds: 160,
        en: 'Xylem carries water and minerals upward, driven by leaf evaporation.',
        vi: 'Mạch gỗ đưa nước và khoáng đi lên nhờ lực kéo thoát hơi nước ở lá.',
      },
      {
        startSeconds: 160,
        endSeconds: 280,
        en: 'Inside leaves, chloroplasts turn light, CO2, and water into sugar and oxygen.',
        vi: 'Trong lá, lục lạp biến ánh sáng, CO2 và nước thành đường và oxy.',
      },
      {
        startSeconds: 280,
        endSeconds: 400,
        en: 'Phloem moves energy-rich sugars from sources to roots, flowers, and seeds.',
        vi: 'Mạch rây vận chuyển đường giàu năng lượng tới rễ, hoa và hạt.',
      },
    ],
    chapters: [
      { timeSeconds: 0, title: { en: 'Plant Vascular Architecture', vi: 'Kiến trúc Mạch dẫn Thực vật' }, summary: { en: 'Overview of dual transport pathways.', vi: 'Tổng quan hai tuyến vận chuyển.' } },
      { timeSeconds: 55, title: { en: 'Xylem & Transpiration Pull', vi: 'Mạch gỗ và Thoát hơi nước' }, summary: { en: 'Cohesion-tension physics in stems.', vi: 'Vật lý lực liên kết–sức căng trong thân.' } },
      { timeSeconds: 160, title: { en: 'Photosynthesis Equation', vi: 'Phương trình Quang hợp' }, summary: { en: 'Light energy stored in chemical bonds.', vi: 'Chuyển hóa quang năng thành hóa năng.' } },
      { timeSeconds: 280, title: { en: 'Phloem & Safety Rules', vi: 'Mạch rây và An toàn Nhận diện' }, summary: { en: 'Sugar allocation and wild plant caution.', vi: 'Phân phối đường và thận trọng với cây hoang.' } },
    ],
    sourceIds: ['src-openstax-bio', 'src-fao-ag', 'src-usgs-water'],
    relatedLessonIds: ['lesson-01-start-again', 'lesson-02-human-body'],
    quiz: [
      {
        id: 'q3-1',
        prompt: {
          en: 'Which plant tissue primarily carries water and dissolved minerals upward from roots to leaves?',
          vi: 'Loại mô thực vật nào chủ yếu dẫn nước và khoáng từ rễ lên lá?',
        },
        options: [
          { en: 'Xylem', vi: 'Mạch gỗ (Xylem)' },
          { en: 'Phloem', vi: 'Mạch rây (Phloem)' },
          { en: 'Bark wax only', vi: 'Chỉ lớp sáp vỏ cây' },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Xylem conducts water upward using cohesion-tension generated by transpiration at leaf stomata.',
          vi: 'Mạch gỗ dẫn nước đi lên nhờ lực kéo thoát hơi nước ở khí khổng.',
        },
      },
      {
        id: 'q3-2',
        prompt: {
          en: 'What is the main safety rule regarding unfamiliar wild plants?',
          vi: 'Nguyên tắc an toàn quan trọng nhất đối với thực vật hoang dã chưa rõ?',
        },
        options: [
          { en: 'Taste a small bite to test.', vi: 'Nếm thử một ít.' },
          { en: 'Never ingest any wild plant without verified expert identification.', vi: 'Không bao giờ ăn thử khi chưa được chuyên gia xác minh.' },
          { en: 'Assume green leaves are always edible.', vi: 'Cho rằng mọi lá xanh đều ăn được.' },
        ],
        correctIndex: 1,
        explanation: {
          en: 'Poisonous and edible plants often share nearly identical silhouettes.',
          vi: 'Nhiều cây độc và cây ăn được có hình dáng gần giống hệt nhau.',
        },
      },
    ],
    productionBrief: {
      objective: { en: 'Illustrate xylem, phloem, stomata, and photosynthesis with interactive simulation links.', vi: 'Minh họa mạch gỗ, mạch rây, khí khổng và quang hợp kết nối mô phỏng tương tác.' },
      targetAudience: { en: 'General learners and biology educators.', vi: 'Học viên đại chúng và giáo viên sinh học.' },
      visualPlan: { en: 'Animated botanical cross-section matching our museum-grade vascular plate.', vi: 'Mặt cắt thực vật hoạt hình đồng bộ minh họa mạch dẫn bảo tàng.' },
      safetyOrAccuracyNotes: { en: 'No edible-foraging claims; strictly emphasize expert plant verification.', vi: 'Không khuyến nghị tự hái ăn; nhấn mạnh xác minh chuyên gia.' },
      estimatedScenes: 7,
    },
  },
];

const REMAINING_BRIEFS: LessonVideoSpec[] = BOOK_SECTIONS.slice(3).map((section) => ({
  id: section.lessonId,
  sectionId: section.id,
  slug: section.slug,
  isPilot: false,
  productionStatus: 'draft',
  format: section.videoFormat,
  title: section.title,
  tagline: section.subtitle,
  durationMinutes: 10 + (section.id % 6),
  aspectImage: null,
  video16x9Url: null,
  video9x16Url: null,
  narration: {
    en: `Production brief for Section ${section.code}: ${section.title.en}. ${section.overview.en}`,
    vi: `Đề cương sản xuất cho Mục ${section.code}: ${section.title.vi}. ${section.overview.vi}`,
  },
  subtitles: [
    {
      startSeconds: 0,
      endSeconds: 40,
      en: `[Draft Cue] Introducing Section ${section.code}: ${section.title.en} — ${section.subtitle.en}.`,
      vi: `[Nháp phụ đề] Giới thiệu Mục ${section.code}: ${section.title.vi} — ${section.subtitle.vi}.`,
    },
  ],
  chapters: [
    {
      timeSeconds: 0,
      title: { en: 'Core Question', vi: 'Câu hỏi Cốt lõi' },
      summary: section.subtitle,
    },
    {
      timeSeconds: 180,
      title: { en: 'Key Principles', vi: 'Nguyên lý Trọng tâm' },
      summary: section.corePrinciples[0],
    },
  ],
  sourceIds: ['src-hungry-minds', section.id <= 14 ? 'src-khan' : 'src-unesco'],
  relatedLessonIds: [
    section.id > 1 ? BOOK_SECTIONS[section.id - 2].lessonId : 'lesson-01-start-again',
    section.id < 23 ? BOOK_SECTIONS[section.id].lessonId : 'lesson-23-society',
  ],
  quiz: [
    {
      id: `q-${section.id}-brief`,
      prompt: {
        en: `Which statement best summarizes Section ${section.code} (${section.title.en})?`,
        vi: `Nhận định nào tóm tắt đúng nhất Mục ${section.code} (${section.title.vi})?`,
      },
      options: [
        section.whyItMatters,
        { en: 'It replaces the need for primary evidence.', vi: 'Thay thế nhu cầu về bằng chứng khoa học gốc.' },
        { en: 'It applies only to ancient empires.', vi: 'Chỉ áp dụng cho đế chế cổ đại.' },
      ],
      correctIndex: 0,
      explanation: section.corePrinciples[0],
    },
  ],
  productionBrief: {
    objective: section.whyItMatters,
    targetAudience: { en: 'General bilingual learners (EN/VI).', vi: 'Học viên song ngữ đại chúng (EN/VI).' },
    visualPlan: {
      en: `Draft storyboard slot for ${section.title.en}: historical timeline plate, diagram callout, and 1 key experiment or archival photo reference.`,
      vi: `Đề cương storyboard cho ${section.title.vi}: dòng thời gian lịch sử, sơ đồ chú thích và tư liệu đối chiếu.`,
    },
    safetyOrAccuracyNotes:
      section.id === 15
        ? { en: 'Strictly historical and civic interpretation; never include actionable weapon instructions.', vi: 'Chỉ trình bày lịch sử và dân sự; tuyệt đối không hướng dẫn chế tạo vũ khí.' }
        : { en: 'Verify all claims against canonical educational sources before moving from draft to reviewed.', vi: 'Xác minh mọi dữ kiện theo nguồn học thuật chuẩn trước khi chuyển từ nháp sang duyệt.' },
    estimatedScenes: 6,
  },
}));

export const ACADEMY_LESSONS: LessonVideoSpec[] = [...PILOT_LESSONS, ...REMAINING_BRIEFS];

export function getLessonById(id: string): LessonVideoSpec | undefined {
  return ACADEMY_LESSONS.find((l) => l.id === id);
}
