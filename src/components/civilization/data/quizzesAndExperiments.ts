import { ExperimentSpec, FlashcardItem } from '../types';

export const FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-01',
    sectionId: 1,
    front: { en: 'Rule of Threes (Survival Priority)', vi: 'Quy tắc Ba (Ưu tiên Sinh tồn)' },
    back: {
      en: 'A practical reminder prioritizing breathable air, thermal shelter, safe drinking water, and food in rough urgency order.',
      vi: 'Quy tắc nhắc nhở ưu tiên không khí, nơi trú ẩn giữ nhiệt, nước sạch và thức ăn theo thứ tự cấp bách.',
    },
  },
  {
    id: 'fc-02',
    sectionId: 2,
    front: { en: 'Homeostasis', vi: 'Cân bằng Nội môi' },
    back: {
      en: 'Dynamic feedback loops keeping body temperature, fluids, oxygen, and pH within healthy ranges.',
      vi: 'Vòng phản hồi động giúp duy trì ổn định thân nhiệt, nước, oxy và độ pH cơ thể.',
    },
  },
  {
    id: 'fc-03',
    sectionId: 3,
    front: { en: 'Xylem vs. Phloem', vi: 'Mạch gỗ và Mạch rây' },
    back: {
      en: 'Xylem lifts water and minerals upward from roots; phloem distributes synthesized sugars from leaves to other organs.',
      vi: 'Mạch gỗ dẫn nước và khoáng từ rễ lên; mạch rây phân phối đường hữu cơ từ lá đến các bộ phận khác.',
    },
  },
  {
    id: 'fc-04',
    sectionId: 6,
    front: { en: 'Annealing', vi: 'Ủ nhiệt (Annealing)' },
    back: {
      en: 'Controlled slow cooling of glass or metal to relieve brittle internal stress.',
      vi: 'Làm nguội chậm có kiểm soát đối với thủy tinh hoặc kim loại nhằm giảm ứng suất giòn bên trong.',
    },
  },
  {
    id: 'fc-05',
    sectionId: 8,
    front: { en: 'Keystone in an Arch', vi: 'Đá khóa Vòm' },
    back: {
      en: 'The wedge-shaped center stone at the crown of a masonry arch that locks compressive forces together.',
      vi: 'Viên đá hình nêm ở đỉnh vòm giúp khóa chặt toàn bộ lực nén của kết cấu.',
    },
  },
  {
    id: 'fc-06',
    sectionId: 9,
    front: { en: 'Mechanical Advantage', vi: 'Lợi thế Cơ học' },
    back: {
      en: 'Output force divided by input effort force (MA = F_out / F_in), achieved by trading distance for force.',
      vi: 'Tỷ số lực đầu ra trên lực đầu vào (MA = F_ra / F_vào), đổi quãng đường lấy lực.',
    },
  },
  {
    id: 'fc-07',
    sectionId: 11,
    front: { en: "Ohm's Law", vi: 'Định luật Ohm' },
    back: {
      en: 'V = I × R — Voltage equals current multiplied by electrical resistance.',
      vi: 'V = I × R — Điện áp bằng cường độ dòng điện nhân điện trở.',
    },
  },
  {
    id: 'fc-08',
    sectionId: 17,
    front: { en: 'Redundant Archives', vi: 'Lưu trữ Phân tán' },
    back: {
      en: 'Keeping verified copies in multiple independent locations protects civilization knowledge from single-point loss.',
      vi: 'Sao lưu tư liệu chuẩn ở nhiều địa điểm độc lập giúp bảo vệ tri thức khỏi mất mát cục bộ.',
    },
  },
  {
    id: 'fc-09',
    sectionId: 20,
    front: { en: 'Spaced Repetition', vi: 'Lặp lại Ngắt quãng' },
    back: {
      en: 'Reviewing key ideas at gradually expanding intervals markedly improves long-term recall.',
      vi: 'Ôn tập kiến thức theo khoảng cách thời gian tăng dần giúp ghi nhớ lâu dài vượt trội.',
    },
  },
  {
    id: 'fc-10',
    sectionId: 23,
    front: { en: 'Public Goods', vi: 'Hàng hóa Công' },
    back: {
      en: 'Shared resources such as clean water systems, roads, libraries, and open education that benefit everyone.',
      vi: 'Nguồn lực chung như nước sạch, đường sá, thư viện và giáo dục mở phục vụ toàn cộng đồng.',
    },
  },
];

export const EXPERIMENTS: ExperimentSpec[] = [
  {
    id: 'exp-water-filter',
    sectionId: 1,
    type: 'water_filter',
    title: {
      en: 'Layered Water Filtration Lab',
      vi: 'Mô phỏng Bộ lọc Nước Nhiều tầng',
    },
    summary: {
      en: 'Adjust coarse gravel, fine sand, and charcoal depths plus disinfection toggle to see turbidity vs microbial safety.',
      vi: 'Điều chỉnh độ dày sỏi, cát mịn, than hoạt tính và công tắc khử trùng để phân biệt độ đục và độ an toàn vi sinh.',
    },
    safetyNote: {
      en: 'Educational simulation only. Never drink untreated or unverified water in real life.',
      vi: 'Chỉ là mô phỏng giáo dục. Không bao giờ uống nước chưa xử lý đạt chuẩn ngoài thực tế.',
    },
  },
  {
    id: 'exp-lever-mechanics',
    sectionId: 9,
    type: 'lever_mechanics',
    title: {
      en: 'Lever & Mechanical Advantage Explorer',
      vi: 'Khám phá Đòn bẩy và Lợi thế Cơ học',
    },
    summary: {
      en: 'Slide the fulcrum and adjust effort arm vs load arm to visualize torque equilibrium and effort reduction.',
      vi: 'Di chuyển điểm tựa để quan sát cân bằng mô-men xoắn và mức giảm lực nâng cần thiết.',
    },
    safetyNote: {
      en: 'Idealized frictionless model for conceptual physics learning.',
      vi: 'Mô hình lý tưởng không ma sát phục vụ học vật lý trực quan.',
    },
  },
  {
    id: 'exp-plant-vascular',
    sectionId: 3,
    type: 'plant_vascular',
    title: {
      en: 'Xylem & Phloem Transpiration Simulator',
      vi: 'Mô phỏng Mạch gỗ & Mạch rây',
    },
    summary: {
      en: 'Tune sunlight, soil moisture, and leaf stomatal opening to see water pull and sugar distribution respond in real time.',
      vi: 'Điều chỉnh ánh sáng, độ ẩm đất và độ mở khí khổng để xem lưu lượng nước và đường thay đổi trực tiếp.',
    },
    safetyNote: {
      en: 'Conceptual biology model based on OpenStax Biology 2e principles.',
      vi: 'Mô hình sinh học khái niệm dựa trên giáo trình OpenStax Biology 2e.',
    },
  },
  {
    id: 'exp-civilization-cascade',
    sectionId: 23,
    type: 'civilization_cascade',
    title: {
      en: 'Infrastructure Interdependency Stress Test',
      vi: 'Mô phỏng Lan truyền Phụ thuộc Hạ tầng',
    },
    summary: {
      en: 'Reduce water, power, sanitation, or trust resilience and observe downstream impacts across health and food systems.',
      vi: 'Giảm độ vững vàng của nước, điện, vệ sinh hoặc niềm tin để xem tác động dây chuyền lên y tế và thực phẩm.',
    },
    safetyNote: {
      en: 'Illustrative systems-thinking toy model—not a real-world risk forecast.',
      vi: 'Mô hình tư duy hệ thống minh họa—không phải dự báo rủi ro thực tế.',
    },
  },
];
