import { BookSectionSpec, LearningPathLevel } from '../types';

export const LEARNING_PATH_LEVELS: LearningPathLevel[] = [
  {
    id: 1,
    slug: 'survival-foundations',
    title: { en: 'Survival Foundations', vi: 'Nền tảng Sinh tồn' },
    summary: {
      en: 'Stabilize water, fire, shelter, basic health literacy, and ecological awareness in the opening days.',
      vi: 'Ổn định nước sạch, lửa, nơi trú ẩn, kiến thức y tế cơ bản và nhận thức sinh thái trong những ngày đầu.',
    },
    milestone: {
      en: 'Safe water, triage priorities, and wild plant caution established.',
      vi: 'Thiết lập nước an toàn, ưu tiên sơ cứu và nguyên tắc thận trọng với thực vật hoang dã.',
    },
    sectionIds: [1, 2, 3],
    estimatedMinutes: 75,
    mapId: 'survival-to-civilization',
  },
  {
    id: 2,
    slug: 'food-and-materials',
    title: { en: 'Food and Materials', vi: 'Thực phẩm và Vật liệu' },
    summary: {
      en: 'Move from foraging to husbandry, preservation, ceramics, metallurgy, fibers, and foundational chemistry.',
      vi: 'Chuyển từ kiếm ăn sang chăn nuôi, bảo quản thực phẩm, gốm, luyện kim, sợi và hóa học vật liệu cơ bản.',
    },
    milestone: {
      en: 'Repeatable calories and durable tools ready for long-term settlement.',
      vi: 'Nguồn năng lượng thực phẩm ổn định và vật liệu bền vững cho định cư lâu dài.',
    },
    sectionIds: [4, 5, 6],
    estimatedMinutes: 80,
    mapId: 'agriculture-food-systems',
  },
  {
    id: 3,
    slug: 'building-and-mechanics',
    title: { en: 'Building and Mechanics', vi: 'Xây dựng và Cơ học' },
    summary: {
      en: 'Multiply human strength through hand tools, structural arches, masonry, levers, gears, and clocks.',
      vi: 'Nhân rộng sức người bằng công cụ cầm tay, kết cấu vòm, nề, đòn bẩy, bánh răng và cơ khí đồng hồ.',
    },
    milestone: {
      en: 'Weatherproof shelters, load-bearing structures, and simple machines.',
      vi: 'Nơi ở chống chịu thời tiết, kết cấu chịu lực và máy móc cơ học đơn giản.',
    },
    sectionIds: [7, 8, 9],
    estimatedMinutes: 85,
    mapId: 'materials-to-manufacturing',
  },
  {
    id: 4,
    slug: 'energy-and-movement',
    title: { en: 'Energy and Movement', vi: 'Năng lượng và Di chuyển' },
    summary: {
      en: 'Harness lenses, electricity, wind navigation, flight principles, and organized industrial production.',
      vi: 'Khai thác thấu kính, điện năng, hàng hải, nguyên lý bay và sản xuất công nghiệp có tổ chức.',
    },
    milestone: {
      en: 'Long-range communication, power generation, and reliable transport.',
      vi: 'Truyền tin đường dài, phát điện và vận tải đáng tin cậy.',
    },
    sectionIds: [10, 11, 12, 13, 14],
    estimatedMinutes: 120,
    mapId: 'energy-and-industry',
  },
  {
    id: 5,
    slug: 'security-and-everyday-life',
    title: { en: 'Security and Everyday Life', vi: 'An ninh và Đời sống Thường nhật' },
    summary: {
      en: 'Examine historical defense concepts alongside sanitation, clothing, domestic craft, and daily comfort.',
      vi: 'Tìm hiểu khái niệm phòng vệ lịch sử song hành với vệ sinh, may mặc, đồ dùng và đời sống thường ngày.',
    },
    milestone: {
      en: 'Resilient households, public hygiene norms, and historical literacy.',
      vi: 'Hộ gia đình bền vững, chuẩn mực vệ sinh công cộng và hiểu biết lịch sử.',
    },
    sectionIds: [15, 16],
    estimatedMinutes: 50,
    mapId: 'community-rebuilding',
  },
  {
    id: 6,
    slug: 'information-and-expression',
    title: { en: 'Information and Expression', vi: 'Tri thức và Biểu đạt' },
    summary: {
      en: 'Preserve civilization through writing systems, printing, visual arts, acoustics, and shared music.',
      vi: 'Lưu giữ nền văn minh qua chữ viết, in ấn, mỹ thuật, âm học và âm nhạc cộng đồng.',
    },
    milestone: {
      en: 'Durable archives, verifiable records, and cultural cohesion.',
      vi: 'Kho lưu trữ bền vững, hồ sơ kiểm chứng được và gắn kết văn hóa.',
    },
    sectionIds: [17, 18, 19],
    estimatedMinutes: 70,
    mapId: 'knowledge-preservation',
  },
  {
    id: 7,
    slug: 'human-ingenuity',
    title: { en: 'Human Ingenuity', vi: 'Trí tuệ Con người' },
    summary: {
      en: 'Study human cognition, cooperation, ergonomics, strategic thinking, and the social role of play.',
      vi: 'Khám phá nhận thức con người, sự hợp tác, nhân trắc, tư duy chiến lược và vai trò của trò chơi.',
    },
    milestone: {
      en: 'Clear models of learning, bias awareness, and collaborative play.',
      vi: 'Mô hình học tập rõ ràng, nhận diện thiên kiến và trò chơi rèn luyện cộng đồng.',
    },
    sectionIds: [20, 21],
    estimatedMinutes: 55,
    mapId: 'science-and-engineering',
  },
  {
    id: 8,
    slug: 'food-culture-and-society',
    title: { en: 'Food Culture and Society', vi: 'Văn hóa Ẩm thực và Xã hội' },
    summary: {
      en: 'Culminate in culinary heritage, trade, law, governance, ethics, and civic institutions.',
      vi: 'Hoàn thiện bằng di sản ẩm thực, thương mại, luật pháp, quản trị, đạo đức và thiết chế công dân.',
    },
    milestone: {
      en: 'Accountable governance, fair exchange, and resilient cultural identity.',
      vi: 'Quản trị minh bạch, trao đổi công bằng và bản sắc văn hóa bền vững.',
    },
    sectionIds: [22, 23],
    estimatedMinutes: 65,
    mapId: 'civilization-interdependencies',
  },
];

export const BOOK_SECTIONS: BookSectionSpec[] = [
  {
    id: 1, code: '01', slug: 'first-things', levelId: 1,
    title: { en: 'First Things', vi: 'Những điều Đầu tiên' },
    subtitle: { en: 'Water, fire, shelter, and orientation', vi: 'Nước, lửa, nơi trú ẩn và định hướng' },
    overview: {
      en: 'Prioritizes immediate physiological needs: clean water filtration and boiling, thermal shelter, controlled firecraft, and finding direction without electronic networks.',
      vi: 'Ưu tiên nhu cầu sinh lý cấp bách: lọc và đun sôi nước, dựng nơi trú ẩn giữ nhiệt, tạo lửa có kiểm soát và định hướng không cần thiết bị điện tử.',
    },
    whyItMatters: {
      en: 'Without clean water and safe shelter, advanced knowledge cannot be acted upon. First principles buy time for rebuilding.',
      vi: 'Không có nước sạch và nơi trú ẩn an toàn, mọi tri thức cao siêu đều chưa thể triển khai. Nguyên lý cơ bản giúp giành lấy thời gian tái thiết.',
    },
    keyTerms: [
      { en: 'Rule of Threes', vi: 'Quy tắc Ba', definition: { en: 'Heuristic prioritizing air, shelter, water, and food in rough urgency order.', vi: 'Quy tắc kinh nghiệm sắp xếp mức ưu tiên: không khí, trú ẩn, nước và thức ăn.' } },
      { en: 'Thermal Mass', vi: 'Khối nhiệt', definition: { en: 'Dense stone or earth that absorbs heat and releases it slowly.', vi: 'Đá hoặc đất đặc hấp thụ nhiệt và tỏa nhiệt chậm.' } },
    ],
    corePrinciples: [
      { en: 'Filter sediment before disinfecting water.', vi: 'Lọc cặn trước khi khử trùng nước.' },
      { en: 'Insulate from the ground before sealing against wind.', vi: 'Cách nhiệt mặt đất trước khi chắn gió.' },
    ],
    videoFormat: 'documentary_lesson',
    lessonId: 'lesson-01-start-again',
    eraLabel: { en: 'Prehistory – Present', vi: 'Tiền sử – Hiện đại' },
  },
  {
    id: 2, code: '02', slug: 'medicine', levelId: 1,
    title: { en: 'Medicine', vi: 'Y học' },
    subtitle: { en: 'Anatomy, hygiene, triage, and physiology', vi: 'Giải phẫu, vệ sinh, phân loại cấp cứu và sinh lý học' },
    overview: {
      en: 'Explores how the human body maintains homeostasis, how sanitation prevents disease outbreaks, and why evidence-based clinical observation replaced superstition.',
      vi: 'Khám phá cách cơ thể duy trì cân bằng nội môi, vai trò của vệ sinh phòng dịch và bước ngoặt quan sát lâm sàng dựa trên bằng chứng.',
    },
    whyItMatters: {
      en: 'Educational literacy around circulation, infection control, and when to seek professional care multiplies community survival.',
      vi: 'Hiểu biết giáo dục về tuần hoàn, kiểm soát nhiễm khuẩn và lúc nào cần bác sĩ giúp bảo vệ sức khỏe cộng đồng.',
    },
    keyTerms: [
      { en: 'Homeostasis', vi: 'Cân bằng nội môi', definition: { en: 'Dynamic regulation keeping internal body conditions stable.', vi: 'Cơ chế điều hòa động giữ ổn định môi trường bên trong cơ thể.' } },
      { en: 'Asepsis', vi: 'Vô khuẩn', definition: { en: 'Practices that prevent microbial contamination.', vi: 'Thực hành ngăn ngừa sự xâm nhập của vi sinh vật.' } },
    ],
    corePrinciples: [
      { en: 'Clean water and hand hygiene outperform late-stage interventions.', vi: 'Nước sạch và vệ sinh tay hiệu quả hơn xử trí muộn.' },
      { en: 'Educational guides never replace licensed clinicians.', vi: 'Tài liệu giáo dục không bao giờ thay thế bác sĩ chuyên môn.' },
    ],
    videoFormat: 'animated_explanation',
    lessonId: 'lesson-02-human-body',
    eraLabel: { en: 'Antiquity – Modern Era', vi: 'Cổ đại – Hiện đại' },
  },
  {
    id: 3, code: '03', slug: 'plants', levelId: 1,
    title: { en: 'Plants', vi: 'Thực vật' },
    subtitle: { en: 'Photosynthesis, vascular transport, and botany', vi: 'Quang hợp, mạch dẫn và thực vật học' },
    overview: {
      en: 'Examines how plants convert sunlight, water, and carbon dioxide into living structure, oxygen, fibers, medicines, and staple crops.',
      vi: 'Tìm hiểu cách thực vật chuyển hóa ánh sáng, nước và khí CO2 thành sinh khối, oxy, sợi dệt, dược liệu và cây lương thực.',
    },
    whyItMatters: {
      en: 'Plants form the energetic base of land ecosystems and supply food, timber, soil stability, and raw fiber.',
      vi: 'Thực vật là nền tảng năng lượng của hệ sinh thái trên cạn, cung cấp thực phẩm, gỗ, giữ đất và nguyên liệu sợi.',
    },
    keyTerms: [
      { en: 'Xylem', vi: 'Mạch gỗ', definition: { en: 'Tissue transporting water and dissolved minerals upward from roots.', vi: 'Mô vận chuyển nước và khoáng chất từ rễ lên lá.' } },
      { en: 'Phloem', vi: 'Mạch rây', definition: { en: 'Tissue distributing synthesized sugars throughout the plant.', vi: 'Mô phân phối đường hữu cơ từ lá đến các cơ quan khác.' } },
    ],
    corePrinciples: [
      { en: 'Never consume wild plants without expert identification.', vi: 'Tuyệt đối không dùng thực vật hoang dã khi chưa xác minh chính xác.' },
      { en: 'Healthy soil microbes underpin plant nutrition.', vi: 'Hệ vi sinh đất khỏe mạnh là nền tảng dinh dưỡng cây trồng.' },
    ],
    videoFormat: 'illustrated_infographic',
    lessonId: 'lesson-03-secret-plants',
    eraLabel: { en: '470M Years Ago – Present', vi: '470 triệu năm – Hiện đại' },
  },
  {
    id: 4, code: '04', slug: 'animals', levelId: 2,
    title: { en: 'Animals', vi: 'Động vật' },
    subtitle: { en: 'Domestication, ecology, and working species', vi: 'Thuần hóa, sinh thái học và vật nuôi' },
    overview: {
      en: 'Surveys ecological roles of fauna, pollination, ethical animal husbandry, and draft partnerships across agricultural history.',
      vi: 'Tổng quan vai trò sinh thái của động vật, thụ phấn, chăn nuôi có trách nhiệm và sức kéo trong lịch sử nông nghiệp.',
    },
    whyItMatters: {
      en: 'Pollinators, soil organisms, and livestock shaped human mobility, nutrition, and trade.',
      vi: 'Côn trùng thụ phấn, sinh vật đất và vật nuôi định hình dinh dưỡng, di chuyển và thương mại.',
    },
    keyTerms: [
      { en: 'Domestication', vi: 'Thuần hóa', definition: { en: 'Multi-generational adaptation of a species to human environments.', vi: 'Quá trình thích nghi qua nhiều thế hệ với môi trường do con người quản lý.' } },
      { en: 'Pollination', vi: 'Thụ phấn', definition: { en: 'Transfer of pollen enabling seed and fruit formation.', vi: 'Sự chuyển phấn hoa giúp tạo hạt và quả.' } },
    ],
    corePrinciples: [
      { en: 'Protect habitat diversity to stabilize pest control.', vi: 'Bảo vệ đa dạng sinh cảnh để cân bằng sâu bệnh.' },
      { en: 'Zoonotic hygiene protects both animals and communities.', vi: 'Vệ sinh thú y bảo vệ cả động vật lẫn cộng đồng.' },
    ],
    videoFormat: 'documentary_lesson',
    lessonId: 'lesson-04-animals',
    eraLabel: { en: 'Neolithic – Present', vi: 'Đồ đá mới – Hiện đại' },
  },
  {
    id: 5, code: '05', slug: 'food', levelId: 2,
    title: { en: 'Food', vi: 'Thực phẩm' },
    subtitle: { en: 'Preservation, fermentation, and nutrition', vi: 'Bảo quản, lên men và dinh dưỡng' },
    overview: {
      en: 'Covers drying, salting, smoking, fermentation, grain milling, and balanced macronutrient planning.',
      vi: 'Bao quát phơi sấy, ướp muối, hun khói, lên men, xay xát ngũ cốc và cân bằng dinh dưỡng.',
    },
    whyItMatters: {
      en: 'Preserving harvest surplus prevents seasonal scarcity and enables specialization.',
      vi: 'Bảo quản mùa vụ dư thừa ngăn thiếu hụt theo mùa và tạo điều kiện chuyên môn hóa lao động.',
    },
    keyTerms: [
      { en: 'Fermentation', vi: 'Lên men', definition: { en: 'Controlled microbial transformation that preserves and enriches food.', vi: 'Quá trình vi sinh có kiểm soát giúp bảo quản và tăng hương vị thực phẩm.' } },
      { en: 'Water Activity', vi: 'Hoạt độ nước', definition: { en: 'Available moisture that influences microbial spoilage.', vi: 'Lượng ẩm tự do ảnh hưởng đến tốc độ hư hỏng do vi sinh.' } },
    ],
    corePrinciples: [
      { en: 'Dry, acidic, or cold conditions slow spoilage organisms.', vi: 'Khô, chua hoặc lạnh làm chậm vi sinh gây hỏng.' },
      { en: 'Follow verified food-safety temperatures and acidity targets.', vi: 'Tuân thủ chuẩn an toàn nhiệt độ và độ chua.' },
    ],
    videoFormat: 'practical_demonstration',
    lessonId: 'lesson-05-food',
    eraLabel: { en: '10,000 BCE – Present', vi: '10.000 TCN – Hiện đại' },
  },
  {
    id: 6, code: '06', slug: 'materials', levelId: 2,
    title: { en: 'Materials', vi: 'Vật liệu' },
    subtitle: { en: 'Clay, glass, timber, fibers, and metals', vi: 'Đất sét, thủy tinh, gỗ, sợi và kim loại' },
    overview: {
      en: 'Traces material transformation from stone and wood to fired ceramics, bronze, iron, steel, paper, and lime mortar.',
      vi: 'Theo dấu hành trình vật liệu từ đá, gỗ đến gốm nung, đồng thau, sắt, thép, giấy và vữa vôi.',
    },
    whyItMatters: {
      en: 'Every engineering leap waits on a material capable of withstanding heat, load, or corrosion.',
      vi: 'Mọi bước nhảy kỹ thuật đều phụ thuộc vật liệu chịu được nhiệt, lực hoặc ăn mòn.',
    },
    keyTerms: [
      { en: 'Smelting', vi: 'Luyện quặng', definition: { en: 'Extracting metal from ore via high heat and reduction.', vi: 'Tách kim loại khỏi quặng bằng nhiệt độ cao và phản ứng khử.' } },
      { en: 'Annealing', vi: 'Ủ nhiệt', definition: { en: 'Controlled cooling to relieve internal stress in glass or metal.', vi: 'Làm nguội có kiểm soát giúp giảm ứng suất nội trong thủy tinh hoặc kim loại.' } },
    ],
    corePrinciples: [
      { en: 'Match material properties (tension vs compression) to the task.', vi: 'Chọn vật liệu theo đặc tính chịu kéo hay chịu nén.' },
      { en: 'Reuse and repair extend scarce material lifetimes.', vi: 'Tái sử dụng và sửa chữa kéo dài vòng đời vật liệu.' },
    ],
    videoFormat: 'animated_explanation',
    lessonId: 'lesson-06-materials',
    eraLabel: { en: 'Stone Age – Modern', vi: 'Đồ đá – Hiện đại' },
  },
  {
    id: 7, code: '07', slug: 'tools', levelId: 3,
    title: { en: 'Tools', vi: 'Công cụ' },
    subtitle: { en: 'Hand tools, measurement, and workshops', vi: 'Dụng cụ cầm tay, đo lường và xưởng chế tác' },
    overview: {
      en: 'Introduces cutting, fastening, measuring, and shaping tools—and the principle of tools that make better tools.',
      vi: 'Giới thiệu công cụ cắt, ghép, đo, tạo hình và nguyên lý công cụ tạo ra công cụ chính xác hơn.',
    },
    whyItMatters: {
      en: 'Precision measurement (plumb lines, squares, calipers) unlocks interchangeable parts.',
      vi: 'Đo lường chuẩn xác (dây dọi, thước vuông, thước cặp) mở khóa linh kiện lắp lẫn.',
    },
    keyTerms: [
      { en: 'Plumb Line', vi: 'Dây dọi', definition: { en: 'Suspended weight establishing a true vertical reference.', vi: 'Vật nặng treo dây xác định phương thẳng đứng chuẩn.' } },
      { en: 'Tolerance', vi: 'Dung sai', definition: { en: 'Permissible variation in a manufactured dimension.', vi: 'Độ sai lệch cho phép trong kích thước gia công.' } },
    ],
    corePrinciples: [
      { en: 'Maintain sharp edges and safe tool guards.', vi: 'Giữ lưỡi sắc và che chắn an toàn khi sử dụng.' },
      { en: 'Verify geometry with reference planes before cutting.', vi: 'Kiểm tra hình học chuẩn trước khi cắt gọt.' },
    ],
    videoFormat: 'practical_demonstration',
    lessonId: 'lesson-07-tools',
    eraLabel: { en: 'Paleolithic – Industrial', vi: 'Đồ đá cũ – Công nghiệp' },
  },
  {
    id: 8, code: '08', slug: 'building', levelId: 3,
    title: { en: 'Building', vi: 'Xây dựng' },
    subtitle: { en: 'Arches, trusses, drainage, and urban form', vi: 'Vòm, giàn, thoát nước và quy hoạch đô thị' },
    overview: {
      en: 'Covers foundations, timber framing, masonry arches, domes, aqueducts, insulation, and flood-resilient siting.',
      vi: 'Bao gồm móng nhà, khung gỗ, vòm đá, mái vòm, cầu dẫn nước, cách nhiệt và chọn vị trí tránh ngập.',
    },
    whyItMatters: {
      en: 'Durable architecture shelters communities from storms, earthquakes, heat, and dampness.',
      vi: 'Kiến trúc bền vững bảo vệ cộng đồng trước bão, động đất, nắng nóng và ẩm mốc.',
    },
    keyTerms: [
      { en: 'Keystone', vi: 'Đá khóa vòm', definition: { en: 'Central wedge stone locking a masonry arch in compression.', vi: 'Viên đá đỉnh khóa chặt vòm chịu nén.' } },
      { en: 'Truss', vi: 'Kết cấu giàn', definition: { en: 'Triangulated framework distributing structural loads efficiently.', vi: 'Khung tam giác phân bổ tải trọng hiệu quả.' } },
    ],
    corePrinciples: [
      { en: 'Keep roofs dry and foundations drained.', vi: 'Giữ mái kín nước và móng thoát ẩm tốt.' },
      { en: 'Triangles resist deformation far better than rectangles.', vi: 'Hình tam giác chống biến dạng tốt hơn hình chữ nhật.' },
    ],
    videoFormat: 'illustrated_infographic',
    lessonId: 'lesson-08-building',
    eraLabel: { en: '3000 BCE – Present', vi: '3000 TCN – Hiện đại' },
  },
  {
    id: 9, code: '09', slug: 'mechanics', levelId: 3,
    title: { en: 'Mechanics', vi: 'Cơ học' },
    subtitle: { en: 'Simple machines, gears, waterwheels, and clocks', vi: 'Máy đơn giản, bánh răng, bánh xe nước và đồng hồ' },
    overview: {
      en: 'Explains levers, pulleys, inclined planes, screws, escapements, flywheels, and energy conversion through motion.',
      vi: 'Giải thích đòn bẩy, ròng rọc, mặt phẳng nghiêng, vít, bộ thoát đồng hồ, bánh đà và truyền động.',
    },
    whyItMatters: {
      en: 'Mechanical advantage turns modest human, wind, or water power into reliable heavy work.',
      vi: 'Lợi thế cơ học biến sức người, gió hoặc nước vừa phải thành công suất làm việc lớn.',
    },
    keyTerms: [
      { en: 'Mechanical Advantage', vi: 'Lợi thế cơ học', definition: { en: 'Ratio of output force to input effort force.', vi: 'Tỷ số giữa lực đầu ra và lực tác dụng đầu vào.' } },
      { en: 'Torque', vi: 'Mô-men xoắn', definition: { en: 'Rotational force equal to force times lever-arm distance.', vi: 'Lực quay bằng tích của lực và cánh tay đòn.' } },
    ],
    corePrinciples: [
      { en: 'Machines trade distance for force while conserving energy.', vi: 'Máy móc đổi quãng đường lấy lực theo bảo toàn năng lượng.' },
      { en: 'Lubrication sharply reduces friction loss and wear.', vi: 'Bôi trơn giúp giảm mạnh ma sát và hao mòn.' },
    ],
    videoFormat: 'animated_explanation',
    lessonId: 'lesson-09-mechanics',
    eraLabel: { en: 'Antiquity – 19th Century', vi: 'Cổ đại – Thế kỷ 19' },
  },
  {
    id: 10, code: '10', slug: 'optics', levelId: 4,
    title: { en: 'Optics', vi: 'Quang học' },
    subtitle: { en: 'Light, lenses, microscopes, and telescopes', vi: 'Ánh sáng, thấu kính, kính hiển vi và kính thiên văn' },
    overview: {
      en: 'Studies reflection, refraction, curved mirrors, spectacles, cameras, microscopy, and astronomical observation.',
      vi: 'Nghiên cứu phản xạ, khúc xạ, gương cong, kính mắt, máy ảnh, hiển vi và quan sát thiên văn.',
    },
    whyItMatters: {
      en: 'Lenses corrected vision, revealed microbes, and opened modern astronomy.',
      vi: 'Thấu kính cải thiện thị lực, phát hiện vi sinh vật và mở ra thiên văn học hiện đại.',
    },
    keyTerms: [
      { en: 'Refraction', vi: 'Khúc xạ', definition: { en: 'Bending of light when entering a medium of different density.', vi: 'Sự bẻ cong tia sáng khi đi qua môi trường chiết suất khác.' } },
      { en: 'Focal Length', vi: 'Tiêu cự', definition: { en: 'Distance from a lens to where parallel rays converge.', vi: 'Khoảng cách từ thấu kính tới điểm hội tụ của tia song song.' } },
    ],
    corePrinciples: [
      { en: 'Never observe the Sun directly through unshielded optics.', vi: 'Không bao giờ nhìn trực tiếp Mặt Trời qua kính quang học không có màng lọc.' },
      { en: 'Surface smoothness controls image sharpness.', vi: 'Độ nhẵn bề mặt quyết định độ sắc nét hình ảnh.' },
    ],
    videoFormat: 'illustrated_infographic',
    lessonId: 'lesson-10-optics',
    eraLabel: { en: '1000 CE – Present', vi: '1000 SCN – Hiện đại' },
  },
  {
    id: 11, code: '11', slug: 'electricity', levelId: 4,
    title: { en: 'Electricity', vi: 'Điện học' },
    subtitle: { en: 'Circuits, magnetism, motors, and safe power', vi: 'Mạch điện, từ trường, động cơ và an toàn điện' },
    overview: {
      en: 'Builds from voltage, current, and resistance to electromagnetic induction, generators, batteries, and grid safety.',
      vi: 'Xây dựng từ điện áp, dòng điện, điện trở đến cảm ứng điện từ, máy phát, pin và an toàn lưới điện.',
    },
    whyItMatters: {
      en: 'Electricity powers lighting, refrigeration, medical devices, computing, and rapid communication.',
      vi: 'Điện năng vận hành chiếu sáng, làm lạnh, thiết bị y tế, tính toán và truyền thông nhanh.',
    },
    keyTerms: [
      { en: 'Ohm’s Law', vi: 'Định luật Ohm', definition: { en: 'V = I × R linking voltage, current, and resistance.', vi: 'V = I × R liên hệ giữa điện áp, cường độ dòng và điện trở.' } },
      { en: 'Induction', vi: 'Cảm ứng điện từ', definition: { en: 'Generating voltage with a changing magnetic field.', vi: 'Sinh điện áp nhờ từ trường biến thiên.' } },
    ],
    corePrinciples: [
      { en: 'Never experiment with mains voltage without qualified supervision.', vi: 'Không tự thử nghiệm điện lưới khi thiếu giám sát chuyên môn.' },
      { en: 'Fuses, grounding, and insulation prevent fires and shock.', vi: 'Cầu chì, nối đất và cách điện giúp ngăn cháy nổ và giật điện.' },
    ],
    videoFormat: 'animated_explanation',
    lessonId: 'lesson-11-electricity',
    eraLabel: { en: '1800 – Present', vi: '1800 – Hiện đại' },
  },
  {
    id: 12, code: '12', slug: 'sailing', levelId: 4,
    title: { en: 'Sailing', vi: 'Hàng hải' },
    subtitle: { en: 'Buoyancy, rigging, stars, and navigation', vi: 'Lực nổi, buồm, thiên văn và dẫn đường biển' },
    overview: {
      en: 'Covers hull buoyancy, tacking into wind, knots, cartography, celestial navigation, and oceanic trade routes.',
      vi: 'Tìm hiểu lực đẩy Ác-si-mét, chạy ngược gió, nút dây, bản đồ học, dẫn đường theo sao và tuyến hàng hải.',
    },
    whyItMatters: {
      en: 'Maritime navigation linked continents, shared crops and ideas, and drove precision timekeeping.',
      vi: 'Hàng hải kết nối lục địa, trao đổi cây trồng, tri thức và thúc đẩy chế tạo đồng hồ chính xác.',
    },
    keyTerms: [
      { en: 'Buoyancy', vi: 'Lực nổi', definition: { en: 'Upward force equal to the weight of displaced fluid.', vi: 'Lực đẩy hướng lên bằng trọng lượng chất lỏng bị chiếm chỗ.' } },
      { en: 'Tacking', vi: 'Chạy chữ chi ngược gió', definition: { en: 'Zigzag sailing maneuver advancing upwind.', vi: 'Chiến thuật bẻ hướng zic-zac để tiến về phía ngược gió.' } },
    ],
    corePrinciples: [
      { en: 'Center of gravity below center of buoyancy favors stability.', vi: 'Trọng tâm thấp hơn tâm nổi giúp tàu ổn định.' },
      { en: 'Latitude is read from stars; longitude needed accurate clocks.', vi: 'Vĩ độ xác định qua sao; kinh độ đòi hỏi đồng hồ chuẩn.' },
    ],
    videoFormat: 'documentary_lesson',
    lessonId: 'lesson-12-sailing',
    eraLabel: { en: '3000 BCE – Present', vi: '3000 TCN – Hiện đại' },
  },
  {
    id: 13, code: '13', slug: 'aviation', levelId: 4,
    title: { en: 'Aviation', vi: 'Hàng không' },
    subtitle: { en: 'Lift, gliders, balloons, and flight physics', vi: 'Lực nâng, tàu lượn, khinh khí cầu và vật lý bay' },
    overview: {
      en: 'Explores lighter-than-air buoyancy, airfoil lift, control surfaces, meteorology, and human-powered to powered flight.',
      vi: 'Khám phá khí cầu, lực nâng cánh máy bay, cánh lái, khí tượng học và lịch sử chinh phục bầu trời.',
    },
    whyItMatters: {
      en: 'Flight compressed global distance for humanitarian aid, mapping, science, and communication.',
      vi: 'Hàng không rút ngắn khoảng cách toàn cầu phục vụ cứu trợ, đo đạc, khoa học và kết nối.',
    },
    keyTerms: [
      { en: 'Airfoil', vi: 'Biên dạng cánh', definition: { en: 'Shaped wing section generating lift through airflow deflection.', vi: 'Thiết diện cánh tạo lực nâng nhờ uốn cong dòng khí.' } },
      { en: 'Angle of Attack', vi: 'Góc tấn', definition: { en: 'Angle between wing chord line and oncoming relative wind.', vi: 'Góc giữa dây cung cánh và hướng dòng khí tới.' } },
    ],
    corePrinciples: [
      { en: 'Balance four forces: lift, weight, thrust, and drag.', vi: 'Cân bằng bốn lực: nâng, trọng lực, đẩy và cản.' },
      { en: 'Weather awareness is fundamental to safe flight planning.', vi: 'Nhận thức thời tiết là nguyên tắc sống còn khi bay.' },
    ],
    videoFormat: 'animated_explanation',
    lessonId: 'lesson-13-aviation',
    eraLabel: { en: '1783 – Present', vi: '1783 – Hiện đại' },
  },
  {
    id: 14, code: '14', slug: 'industry', levelId: 4,
    title: { en: 'Industry', vi: 'Công nghiệp' },
    subtitle: { en: 'Interchangeable parts, logistics, and quality', vi: 'Linh kiện lắp lẫn, hậu cần và kiểm soát chất lượng' },
    overview: {
      en: 'Examines how workshops scale into factories through standardization, assembly flows, power transmission, and safety standards.',
      vi: 'Phân tích cách xưởng thủ công mở rộng thành công nghiệp qua chuẩn hóa, dây chuyền, truyền động và an toàn.',
    },
    whyItMatters: {
      en: 'Standardized production makes medicine, glass, clean water pipes, and books widely affordable.',
      vi: 'Sản xuất chuẩn hóa giúp thuốc men, ống nước sạch, thủy tinh và sách vở đến với số đông.',
    },
    keyTerms: [
      { en: 'Standardization', vi: 'Chuẩn hóa', definition: { en: 'Agreed dimensions and methods enabling repeatable quality.', vi: 'Quy chuẩn kích thước và quy trình giúp đảm bảo chất lượng ổn định.' } },
      { en: 'Supply Chain', vi: 'Chuỗi cung ứng', definition: { en: 'Network transforming raw inputs into delivered goods.', vi: 'Mạng lưới chuyển nguyên liệu thô thành sản phẩm hoàn thiện.' } },
    ],
    corePrinciples: [
      { en: 'Bottlenecks govern total system throughput.', vi: 'Nút thắt cổ chai quyết định năng suất toàn hệ thống.' },
      { en: 'Worker safety and waste recovery sustain industrial output.', vi: 'An toàn lao động và tái chế chất thải duy trì sản xuất bền vững.' },
    ],
    videoFormat: 'long_episode',
    lessonId: 'lesson-14-industry',
    eraLabel: { en: '1760 – Present', vi: '1760 – Hiện đại' },
  },
  {
    id: 15, code: '15', slug: 'military', levelId: 5,
    title: { en: 'Military', vi: 'Lịch sử Phòng vệ' },
    subtitle: { en: 'Fortifications, signaling, and conflict history', vi: 'Thành lũy, tín hiệu và lịch sử xung đột' },
    overview: {
      en: 'Historical and civic study of fortifications, coastal beacons, defensive engineering, and how societies avoided or mitigated conflict.',
      vi: 'Nghiên cứu lịch sử về thành lũy, đèn hiệu ven biển, kỹ thuật phòng thủ và cách xã hội ngăn ngừa xung đột.',
    },
    whyItMatters: {
      en: 'Understanding historical defense clarifies how diplomacy, law, and logistics preserve peace. Strictly non-instructional historical context.',
      vi: 'Hiểu lịch sử phòng vệ giúp thấy rõ vai trò của ngoại giao, luật pháp và hậu cần trong gìn giữ hòa bình.',
    },
    keyTerms: [
      { en: 'Logistics', vi: 'Hậu cần', definition: { en: 'Planning movement of supplies, water, and care.', vi: 'Lập kế hoạch vận chuyển vật tư, nước và chăm sóc.' } },
      { en: 'Signal Tower', vi: 'Tháp tín hiệu', definition: { en: 'Visual relay network carrying warnings across long distances.', vi: 'Mạng lưới tháp truyền tin cảnh báo đường dài bằng ánh sáng hoặc cờ.' } },
    ],
    corePrinciples: [
      { en: 'Curriculum covers strictly historical interpretation, never weapon fabrication.', vi: 'Chương trình chỉ nghiên cứu lịch sử, tuyệt đối không hướng dẫn chế tạo vũ khí.' },
      { en: 'Resilient peace rests on institutions, law, and mutual trade.', vi: 'Hòa bình bền vững dựa trên thiết chế, luật pháp và thương mại công bằng.' },
    ],
    videoFormat: 'documentary_lesson',
    lessonId: 'lesson-15-military',
    eraLabel: { en: 'Ancient – Modern History', vi: 'Cổ đại – Cận đại' },
  },
  {
    id: 16, code: '16', slug: 'everyday-life', levelId: 5,
    title: { en: 'Everyday Life', vi: 'Đời sống Thường nhật' },
    subtitle: { en: 'Soap, textiles, sanitation, and household craft', vi: 'Xà phòng, dệt may, vệ sinh và sinh hoạt gia đình' },
    overview: {
      en: 'Celebrates the unsung inventions that sustain dignity and comfort: clean clothes, soap chemistry, bedding, lighting, and waste systems.',
      vi: 'Tôn vinh những phát minh thầm lặng giữ gìn phẩm giá và tiện nghi: xà phòng, vải dệt, chiếu sáng và xử lý rác thải.',
    },
    whyItMatters: {
      en: 'Most gains in healthy lifespan grew from humble domestic infrastructure rather than headline monuments.',
      vi: 'Phần lớn tuổi thọ khỏe mạnh tăng lên nhờ hạ tầng sinh hoạt giản dị hơn là công trình đồ sộ.',
    },
    keyTerms: [
      { en: 'Sanitation', vi: 'Vệ sinh môi trường', definition: { en: 'Systems separating human waste from drinking water.', vi: 'Hệ thống tách biệt chất thải khỏi nguồn nước sinh hoạt.' } },
      { en: 'Weaving', vi: 'Dệt vải', definition: { en: 'Interlacing warp and weft threads into durable fabric.', vi: 'Đan xen sợi dọc và sợi ngang tạo thành tấm vải bền.' } },
    ],
    corePrinciples: [
      { en: 'Separate clean water intake from downstream waste.', vi: 'Tách biệt điểm lấy nước sạch ở thượng nguồn và chất thải ở hạ lưu.' },
      { en: 'Repairable household goods foster economic resilience.', vi: 'Đồ dùng dễ sửa chữa giúp gia đình bền vững.' },
    ],
    videoFormat: 'short_vertical',
    lessonId: 'lesson-16-everyday-life',
    eraLabel: { en: 'All Eras', vi: 'Mọi thời đại' },
  },
  {
    id: 17, code: '17', slug: 'word', levelId: 6,
    title: { en: 'Word', vi: 'Ngôn từ & Chữ viết' },
    subtitle: { en: 'Language, scripts, paper, and printing', vi: 'Ngôn ngữ, văn tự, giấy và in ấn' },
    overview: {
      en: 'Traces writing from clay tokens and alphabets to Vietnamese Chữ Quốc Ngữ, papermaking, movable type, and public libraries.',
      vi: 'Hành trình chữ viết từ thẻ đất sét, bảng chữ cái đến chữ Quốc ngữ, nghề làm giấy, in chữ rời và thư viện công cộng.',
    },
    whyItMatters: {
      en: 'Written language allows every generation to stand on the shoulders of the last instead of starting over.',
      vi: 'Chữ viết giúp thế hệ sau kế thừa trực tiếp thành tựu thế hệ trước mà không phải làm lại từ đầu.',
    },
    keyTerms: [
      { en: 'Movable Type', vi: 'Chữ in rời', definition: { en: 'Reusable individual character blocks speeding book reproduction.', vi: 'Các con chữ rời tái sử dụng giúp nhân bản sách nhanh chóng.' } },
      { en: 'Archive', vi: 'Kho lưu trữ', definition: { en: 'Curated durable storage protecting primary records.', vi: 'Nơi bảo quản lâu dài, có hệ thống đối với tư liệu gốc.' } },
    ],
    corePrinciples: [
      { en: 'Redundancy protects knowledge better than a single vault.', vi: 'Sao lưu phân tán bảo vệ tri thức tốt hơn một kho duy nhất.' },
      { en: 'Plain bilingual terminology widens access.', vi: 'Thuật ngữ song ngữ rõ ràng giúp mở rộng tiếp cận tri thức.' },
    ],
    videoFormat: 'documentary_lesson',
    lessonId: 'lesson-17-word',
    eraLabel: { en: '3200 BCE – Present', vi: '3200 TCN – Hiện đại' },
  },
  {
    id: 18, code: '18', slug: 'art', levelId: 6,
    title: { en: 'Art', vi: 'Mỹ thuật' },
    subtitle: { en: 'Pigments, perspective, and visual memory', vi: 'Sắc tố, phối cảnh và ký ức thị giác' },
    overview: {
      en: 'Explores mineral pigments, drawing geometry, anatomical proportion, printmaking, and visual storytelling across cultures.',
      vi: 'Khám phá sắc tố khoáng, hình học phối cảnh, tỷ lệ, tranh khắc và nghệ thuật kể chuyện thị giác qua các nền văn hóa.',
    },
    whyItMatters: {
      en: 'Visual craft preserves history, illustrates scientific mechanisms, and cultivates shared empathy.',
      vi: 'Mỹ thuật lưu giữ lịch sử, minh họa cơ chế khoa học và nuôi dưỡng sự đồng cảm cộng đồng.',
    },
    keyTerms: [
      { en: 'Perspective', vi: 'Phối cảnh', definition: { en: 'Geometric method conveying three-dimensional depth on flat surfaces.', vi: 'Phương pháp hình học tạo chiều sâu không gian 3D trên mặt phẳng.' } },
      { en: 'Pigment', vi: 'Sắc tố', definition: { en: 'Insoluble colored particle suspended in a binder medium.', vi: 'Hạt màu khoáng hoặc hữu cơ phân tán trong chất kết dính.' } },
    ],
    corePrinciples: [
      { en: 'Observation precedes stylized expression.', vi: 'Quan sát kỹ lưỡng là nền tảng của sáng tạo.' },
      { en: 'Document provenance when preserving cultural artwork.', vi: 'Ghi rõ nguồn gốc khi bảo tồn tác phẩm văn hóa.' },
    ],
    videoFormat: 'illustrated_infographic',
    lessonId: 'lesson-18-art',
    eraLabel: { en: '40,000 BCE – Present', vi: '40.000 TCN – Hiện đại' },
  },
  {
    id: 19, code: '19', slug: 'music', levelId: 6,
    title: { en: 'Music', vi: 'Âm nhạc' },
    subtitle: { en: 'Acoustics, instruments, and social harmony', vi: 'Âm học, nhạc cụ và hòa hợp xã hội' },
    overview: {
      en: 'Connects vibration physics, string ratios, woodwinds, percussion, tuning systems, and Vietnam’s and the world’s musical traditions.',
      vi: 'Kết nối vật lý dao động, tỷ lệ dây đàn, nhạc cụ hơi/gõ, hệ thống lên dây và di sản âm nhạc Việt Nam lẫn thế giới.',
    },
    whyItMatters: {
      en: 'Shared music coordinates labor, encodes oral memory, and helps communities heal through disruption.',
      vi: 'Âm nhạc gắn kết cộng đồng, lưu giữ ký ức truyền khẩu và chữa lành tinh thần sau biến động.',
    },
    keyTerms: [
      { en: 'Harmonic Ratio', vi: 'Tỷ lệ hòa âm', definition: { en: 'Simple whole-number string length ratios yielding consonant intervals.', vi: 'Tỷ số nguyên đơn giản của chiều dài dây tạo quãng âm thuận tai.' } },
      { en: 'Resonance', vi: 'Cộng hưởng', definition: { en: 'Amplified vibration inside an instrument cavity.', vi: 'Sự khuếch đại dao động bên trong hộp cộng hưởng.' } },
    ],
    corePrinciples: [
      { en: 'Pitch rises as vibrating length shortens or tension grows.', vi: 'Cao độ tăng khi dây ngắn lại hoặc căng hơn.' },
      { en: 'Rhythm strengthens group memory and emotional balance.', vi: 'Nhịp điệu củng cố trí nhớ tập thể và cân bằng cảm xúc.' },
    ],
    videoFormat: 'short_vertical',
    lessonId: 'lesson-19-music',
    eraLabel: { en: 'Prehistory – Present', vi: 'Tiền sử – Hiện đại' },
  },
  {
    id: 20, code: '20', slug: 'human', levelId: 7,
    title: { en: 'Human', vi: 'Con người' },
    subtitle: { en: 'Cognition, empathy, and learning science', vi: 'Nhận thức, đồng cảm và khoa học học tập' },
    overview: {
      en: 'Examines memory, cognitive biases, cooperation, habit formation, and how humans think clearly under uncertainty.',
      vi: 'Tìm hiểu trí nhớ, thiên kiến nhận thức, hợp tác, hình thành thói quen và tư duy rõ ràng trước bất định.',
    },
    whyItMatters: {
      en: 'Rebuilding tools fails without understanding how people trust, decide, teach, and recover together.',
      vi: 'Tái thiết công cụ sẽ thất bại nếu không hiểu cách con người tin tưởng, ra quyết định và dạy nhau.',
    },
    keyTerms: [
      { en: 'Cognitive Bias', vi: 'Thiên kiến nhận thức', definition: { en: 'Systematic mental shortcut that can distort judgment.', vi: 'Lối tắt tư duy mang tính hệ thống có thể làm lệch đánh giá.' } },
      { en: 'Spaced Repetition', vi: 'Lặp lại ngắt quãng', definition: { en: 'Reviewing concepts at expanding intervals to cement memory.', vi: 'Ôn tập theo khoảng cách tăng dần để ghi nhớ bền vững.' } },
    ],
    corePrinciples: [
      { en: 'Name uncertainty honestly rather than overstating confidence.', vi: 'Nêu rõ sự bất định thay vì tự tin quá mức.' },
      { en: 'Diverse perspectives reduce blind spots.', vi: 'Đa dạng góc nhìn giúp giảm điểm mù tư duy.' },
    ],
    videoFormat: 'animated_explanation',
    lessonId: 'lesson-20-human',
    eraLabel: { en: '300,000 BCE – Present', vi: '300.000 TCN – Hiện đại' },
  },
  {
    id: 21, code: '21', slug: 'games', levelId: 7,
    title: { en: 'Games', vi: 'Trò chơi' },
    subtitle: { en: 'Strategy, probability, and social play', vi: 'Chiến lược, xác suất và trò chơi xã hội' },
    overview: {
      en: 'Explores ancient board games, athletic fairness, rules design, mathematical probability, and cooperative problem-solving.',
      vi: 'Khám phá cờ cổ đại, tinh thần thể thao công bằng, thiết kế luật chơi, xác suất và hợp tác giải quyết vấn đề.',
    },
    whyItMatters: {
      en: 'Games rehearse strategy, negotiation, patience, and rule-following in safe low-risk arenas.',
      vi: 'Trò chơi rèn luyện tư duy chiến lược, thương lượng, kiên nhẫn và tôn trọng luật chơi an toàn.',
    },
    keyTerms: [
      { en: 'Game Theory', vi: 'Lý thuyết trò chơi', definition: { en: 'Analysis of strategic decisions among interdependent players.', vi: 'Phân tích quyết định chiến lược giữa nhiều bên tương tác.' } },
      { en: 'Fair Play', vi: 'Chơi đẹp', definition: { en: 'Shared adherence to transparent rules and mutual respect.', vi: 'Cùng tuân thủ luật minh bạch và tôn trọng lẫn nhau.' } },
    ],
    corePrinciples: [
      { en: 'Clear rules transform rivalry into constructive learning.', vi: 'Luật chơi rõ ràng biến cạnh tranh thành học hỏi tích cực.' },
      { en: 'Expected value helps assess uncertain choices.', vi: 'Giá trị kỳ vọng giúp cân nhắc lựa chọn bất định.' },
    ],
    videoFormat: 'short_vertical',
    lessonId: 'lesson-21-games',
    eraLabel: { en: '3100 BCE – Present', vi: '3100 TCN – Hiện đại' },
  },
  {
    id: 22, code: '22', slug: 'delicatessen', levelId: 8,
    title: { en: 'Delicatessen', vi: 'Ẩm thực Tinh hoa' },
    subtitle: { en: 'Culinary craft, fermentation, and heritage', vi: 'Nghệ thuật ẩm thực, lên men và di sản vị giác' },
    overview: {
      en: 'Explores bread, cheese, tea, coffee, spices, sauces (including nước mắm), and the hospitality rituals that turn survival into culture.',
      vi: 'Khám phá bánh mì, phô mai, trà, cà phê, gia vị, nước mắm và nghi thức hiếu khách nâng tầm sinh tồn thành văn hóa.',
    },
    whyItMatters: {
      en: 'Shared meals bridge generations, encode agricultural geography, and celebrate abundance responsibly.',
      vi: 'Bữa ăn chung kết nối các thế hệ, lưu giữ địa lý nông nghiệp và tôn vinh bản sắc địa phương.',
    },
    keyTerms: [
      { en: 'Maillard Reaction', vi: 'Phản ứng Maillard', definition: { en: 'Chemical browning between amino acids and sugars under heat.', vi: 'Phản ứng tạo màu nâu và hương thơm giữa đạm và đường khi gia nhiệt.' } },
      { en: 'Terroir', vi: 'Thổ nhưỡng', definition: { en: 'Regional climate and soil imprint on flavor.', vi: 'Dấu ấn khí hậu và đất đai tạo nên hương vị đặc trưng.' } },
    ],
    corePrinciples: [
      { en: 'Crafted flavor grows from patience, hygiene, and balance.', vi: 'Hương vị tinh tế đến từ kiên nhẫn, vệ sinh và cân bằng.' },
      { en: 'Culinary traditions preserve biodiversity of heirloom crops.', vi: 'Ẩm thực truyền thống giúp bảo tồn giống cây bản địa.' },
    ],
    videoFormat: 'documentary_lesson',
    lessonId: 'lesson-22-delicatessen',
    eraLabel: { en: 'Antiquity – Present', vi: 'Cổ đại – Hiện đại' },
  },
  {
    id: 23, code: '23', slug: 'society', levelId: 8,
    title: { en: 'Society', vi: 'Xã hội' },
    subtitle: { en: 'Law, trade, ethics, and civic institutions', vi: 'Luật pháp, thương mại, đạo đức và thiết chế công dân' },
    overview: {
      en: 'Examines how people coordinate at scale through shared agreements, currency, transparent governance, public education, and stewardship.',
      vi: 'Phân tích cách con người hợp tác quy mô lớn nhờ khế ước chung, tiền tệ, quản trị minh bạch, giáo dục công và trách nhiệm cộng đồng.',
    },
    whyItMatters: {
      en: 'Technology multiplies capability; ethics and institutions determine whether it serves human flourishing.',
      vi: 'Công nghệ khuếch đại năng lực; đạo đức và thiết chế quyết định năng lực ấy có phục vụ hạnh phúc con người hay không.',
    },
    keyTerms: [
      { en: 'Social Contract', vi: 'Khế ước xã hội', definition: { en: 'Mutual framework balancing rights, duties, and shared law.', vi: 'Thỏa thuận chung cân bằng giữa quyền lợi, nghĩa vụ và pháp quyền.' } },
      { en: 'Public Goods', vi: 'Hàng hóa công', definition: { en: 'Shared resources like clean water, roads, and open education.', vi: 'Tài nguyên chung như nước sạch, đường sá và giáo dục mở.' } },
    ],
    corePrinciples: [
      { en: 'Trust grows where rules apply equally and transparently.', vi: 'Niềm tin lớn lên khi luật lệ minh bạch và công bằng.' },
      { en: 'Intergenerational stewardship preserves options for the future.', vi: 'Quản trị có trách nhiệm giữa các thế hệ gìn giữ tương lai chung.' },
    ],
    videoFormat: 'long_episode',
    lessonId: 'lesson-23-society',
    eraLabel: { en: '4000 BCE – Present', vi: '4000 TCN – Hiện đại' },
  },
];

export const VIDEO_FORMAT_LABELS: Record<string, { en: string; vi: string }> = {
  animated_explanation: { en: 'Animated Explanation', vi: 'Minh họa Hoạt hình' },
  documentary_lesson: { en: 'Documentary Lesson', vi: 'Bài giảng Tài liệu' },
  practical_demonstration: { en: 'Practical Demonstration', vi: 'Thực hành Minh họa' },
  illustrated_infographic: { en: 'Illustrated Infographic', vi: 'Đồ họa Thông tin' },
  short_vertical: { en: 'Short Vertical (9:16)', vi: 'Bài ngắn Dọc (9:16)' },
  long_episode: { en: 'Long-Form Episode', vi: 'Tập Chuyên sâu' },
};
