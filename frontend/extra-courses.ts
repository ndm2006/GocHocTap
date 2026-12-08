interface Lesson {
  title: string;
  example: string;
  practice: string;
}

interface Topic {
  title: string;
  shortTitle: string;
  description: string;
  lessons: [Lesson, Lesson];
  question: string;
  choices: [string, string, string];
  answer: number;
}

const topics: Topic[] = [
  {
    title: 'Lập kế hoạch học tập trong một tuần',
    shortTitle: 'Kế hoạch học tập',
    description:
      'Biến mục tiêu thành các phiên học có đầu ra rõ ràng và điều chỉnh lịch sau khi thử.',
    lessons: [
      {
        title: 'Chia mục tiêu thành việc nhỏ',
        example:
          'Với mục tiêu ôn phân số, bóc thành đọc hai ví dụ, giải bốn bài và giải thích một lỗi sai. Mỗi việc kết thúc bằng một sản phẩm kiểm tra được.',
        practice: 'Viết ba việc có đầu ra đo được cho một chủ đề bạn muốn ôn.',
      },
      {
        title: 'Xếp lịch và kiểm tra cuối tuần',
        example:
          'Đặt hai phiên 25 phút vào thứ ba và thứ năm. Dành 10 phút vào thứ bảy để so đáp án và dùng một khoảng dự phòng khi lịch thay đổi.',
        practice:
          'Điền ba phiên vào lịch. Sau mỗi phiên, ghi đầu ra thực tế và điều chỉnh phiên kế tiếp nếu cần.',
      },
    ],
    question: 'Đầu ra nào dễ kiểm tra nhất sau một phiên học?',
    choices: ['Học thật chăm', 'Giải và đối chiếu 4 bài', 'Ngồi ở bàn học'],
    answer: 1,
  },
  {
    title: 'Đọc biểu đồ và đặt câu hỏi về dữ liệu',
    shortTitle: 'Đọc biểu đồ',
    description: 'Đọc trục, đơn vị và mẫu số trước khi rút ra kết luận từ số liệu.',
    lessons: [
      {
        title: 'Đọc trục và đơn vị',
        example:
          'Hai cột có giá trị 40 và 45. Nếu trục tung bắt đầu ở 35, chênh lệch trông lớn hơn so với biểu đồ bắt đầu ở 0. Chênh lệch dữ liệu vẫn là 5 đơn vị.',
        practice:
          'Vẽ hai biểu đồ cột cho dãy 40, 45, 50 với hai điểm bắt đầu khác nhau. Viết nhận xét dựa trên số liệu gốc.',
      },
      {
        title: 'So sánh tỷ lệ',
        example:
          'Lớp A có 12 trên 20 người nộp bài, tương đương 60%. Lớp B có 15 trên 30 người, tương đương 50%. Lớp B có nhiều lượt nộp hơn về số lượng.',
        practice: 'Tính tỷ lệ 18/24 và 20/40. Viết một câu cho số lượng và một câu cho tỷ lệ.',
      },
    ],
    question: 'Thông tin nào cần biết để đổi 15 lượt nộp thành tỷ lệ?',
    choices: ['Màu biểu đồ', 'Số ngày trong tuần', 'Tổng số người trong nhóm'],
    answer: 2,
  },
  {
    title: 'Viết email học tập rõ ràng',
    shortTitle: 'Viết email',
    description: 'Viết tiêu đề, trình bày bối cảnh và đặt một yêu cầu rõ ràng.',
    lessons: [
      {
        title: 'Viết tiêu đề xác định việc cần làm',
        example:
          'Tiêu đề «Nhóm 3 xin góp ý đề cương trước thứ Năm» nói rõ người gửi, việc cần làm và thời điểm mong muốn.',
        practice:
          'Viết lại tiêu đề «Em hỏi bài» cho tình huống xin xác nhận yêu cầu của bài thực hành số 2.',
      },
      {
        title: 'Kiểm tra nội dung trước khi gửi',
        example:
          'Mở đầu bằng bối cảnh ngắn, tiếp theo là câu hỏi và thời điểm cần phản hồi. Kiểm tra người nhận, tệp đính kèm và quyền truy cập tệp.',
        practice:
          'Soạn một email giả lập trong năm câu để gửi bản nháp cho người hướng dẫn và xin góp ý về một mục cụ thể.',
      },
    ],
    question: 'Việc nào nên làm trước khi gửi liên kết bản nháp?',
    choices: [
      'Kiểm tra người nhận và quyền mở liên kết',
      'Đổi tất cả chữ thành in hoa',
      'Để trống tiêu đề',
    ],
    answer: 0,
  },
  {
    title: 'Thiết kế slide thuyết trình cơ bản',
    shortTitle: 'Thiết kế slide',
    description: 'Lên mạch trình bày và làm slide dễ đọc cho một bài nói ngắn.',
    lessons: [
      {
        title: 'Chọn thông điệp cho mỗi slide',
        example:
          'Tiêu đề «Ba nguyên nhân khiến nhóm nộp muộn» giúp người nghe biết ngay mục đích của slide. Mỗi nguyên nhân có một ví dụ ngắn để người trình bày nói thêm.',
        practice:
          'Viết ba tiêu đề cho bài nói hai phút về một buổi học nhóm. Mỗi tiêu đề diễn đạt một ý chính.',
      },
      {
        title: 'Rà soát khả năng đọc',
        example:
          'Dùng tương phản rõ, chữ lớn và trực tiếp ghi nhãn lên biểu đồ. Thử xem slide từ cuối phòng hoặc thu nhỏ cửa sổ trước khi trình bày.',
        practice:
          'Tạo một slide có biểu đồ hai cột và nhãn trực tiếp. Thử bỏ màu để xác nhận vẫn phân biệt được giá trị.',
      },
    ],
    question: 'Cách nào giúp đọc biểu đồ khi người xem khó phân biệt màu?',
    choices: ['Thêm nhiều màu', 'Ghi nhãn trực tiếp lên cột', 'Xóa tên trục'],
    answer: 1,
  },
  {
    title: 'Tổ chức tệp cho dự án nhóm',
    shortTitle: 'Tổ chức tệp',
    description: 'Sắp xếp thư mục và đặt tên phiên bản dễ tìm cho cả nhóm.',
    lessons: [
      {
        title: 'Tạo cấu trúc thư mục',
        example:
          'Dùng các thư mục Nguon, Ban-nhap và Ban-nop. Một bảng số liệu đầu vào nằm trong Nguon; tài liệu đang chỉnh nằm trong Ban-nhap.',
        practice:
          'Vẽ cây thư mục cho nhóm có báo cáo, ảnh khảo sát và slide trình bày. Chọn nơi lưu mỗi tệp.',
      },
      {
        title: 'Đặt tên và quản lý phiên bản',
        example:
          'Tên bao-cao-2026-09-10-v02.docx mô tả chủ đề, ngày và phiên bản. Thư mục Ban-nop chỉ chứa phiên bản đã kiểm tra để tránh chọn nhầm.',
        practice:
          'Đặt tên cho hai bản nháp và một bản nộp giả lập. Viết một quy ước ngắn để bạn cùng nhóm làm giống nhau.',
      },
    ],
    question: 'Tên nào giúp nhận biết phiên bản rõ nhất?',
    choices: ['moi-nhat.docx', 'file1.docx', 'bao-cao-2026-09-10-v02.docx'],
    answer: 2,
  },
  {
    title: 'Kỹ năng ghi chú và ôn tập chủ động',
    shortTitle: 'Ghi chú và ôn tập',
    description: 'Chuyển ghi chú thành câu hỏi tự kiểm tra và lên lịch ôn lại các phần còn yếu.',
    lessons: [
      {
        title: 'Đổi ghi chú thành câu hỏi',
        example:
          'Từ ghi chú «nước đổi trạng thái khi nhận hoặc mất nhiệt», viết câu hỏi «Nước thay đổi như thế nào khi mất đủ nhiệt?». Thử trả lời trước khi xem lại.',
        practice:
          'Chọn một đoạn bài mình đã học và viết ba câu hỏi, gồm một câu yêu cầu nêu ví dụ.',
      },
      {
        title: 'Ôn theo lỗi sai',
        example:
          'Sau khi tự kiểm tra, đánh dấu câu chưa trả lời được. Xem lại ví dụ, giải thích lỗi và thử hỏi lại câu đó vào buổi sau.',
        practice:
          'Tạo bảng gồm câu hỏi, lỗi thường gặp và ngày ôn tiếp. Điền hai câu bạn muốn tập thêm.',
      },
    ],
    question: 'Thao tác nào là tự kiểm tra chủ động?',
    choices: ['Che đáp án và tự trả lời', 'Chỉ tô màu đề mục', 'Chép lại nguyên văn'],
    answer: 0,
  },
  {
    title: 'Tìm và đánh giá nguồn thông tin',
    shortTitle: 'Đánh giá nguồn',
    description: 'Tìm kiếm có mục tiêu và kiểm tra tác giả, thời điểm, bằng chứng của một nguồn.',
    lessons: [
      {
        title: 'Viết câu hỏi và chọn từ khóa',
        example:
          'Từ câu hỏi «cây trồng trong lớp cần ánh sáng ra sao?», thử các cụm «ánh sáng cây trong nhà» và «dấu hiệu cây thiếu sáng». Giữ lại các từ phân biệt chủ đề.',
        practice: 'Viết hai truy vấn khác nhau cho câu hỏi về cách giảm rác giấy trong trường.',
      },
      {
        title: 'Đối chiếu tuyên bố với nguồn gốc',
        example:
          'Khi hai trang cùng nêu một con số, hãy tìm nơi công bố ban đầu, thời điểm đo và cách lấy mẫu. Hai bài dẫn cùng một báo cáo chỉ là một nguồn bằng chứng.',
        practice:
          'Chọn một tuyên bố và ghi lại tên tác giả, ngày công bố, đường dẫn gốc và một câu hỏi còn bỏ ngỏ.',
      },
    ],
    question: 'Hai bài đều dẫn cùng một báo cáo. Có bao nhiêu nguồn bằng chứng độc lập?',
    choices: ['Hai', 'Một', 'Ba'],
    answer: 1,
  },
  {
    title: 'Tạo biểu mẫu khảo sát ngắn',
    shortTitle: 'Khảo sát ngắn',
    description: 'Viết câu hỏi trung lập, thử biểu mẫu và đếm kết quả từ dữ liệu giả lập.',
    lessons: [
      {
        title: 'Viết câu hỏi một ý',
        example:
          '«Phòng học có yên tĩnh và đủ sáng không?» gộp hai ý. Tách thành hai câu để người trả lời đánh giá riêng từng việc.',
        practice:
          'Tách một câu hỏi về thời lượng và chất lượng buổi học thành hai câu. Tạo thang đo có nhãn ở hai đầu.',
      },
      {
        title: 'Thử biểu mẫu bằng dữ liệu giả lập',
        example:
          'Cho 8 phản hồi mô phỏng, đếm 3 lựa chọn Có, 4 Không và 1 Bỏ trống. Báo cáo rõ tỷ lệ 3/7 nếu chỉ tính người đã trả lời câu đó.',
        practice:
          'Tạo sáu hàng phản hồi giả lập. Tính tỷ lệ trên toàn bộ và trên câu trả lời hợp lệ.',
      },
    ],
    question: 'Cách sửa câu hỏi gộp hai ý là gì?',
    choices: ['Bắt buộc trả lời Có', 'Thêm dấu chấm than', 'Tách thành hai câu'],
    answer: 2,
  },
  {
    title: 'Làm việc nhóm với bảng công việc',
    shortTitle: 'Bảng công việc',
    description: 'Theo dõi người phụ trách, hạn và tiêu chí hoàn thành trên bảng chung.',
    lessons: [
      {
        title: 'Viết một thẻ công việc rõ ràng',
        example:
          'Thẻ «Soạn hai biểu đồ cho báo cáo» có người phụ trách, hạn và điều kiện bàn giao. Mỗi biểu đồ có tiêu đề và ghi đơn vị.',
        practice:
          'Tạo ba thẻ cho một dự án lớp học. Ghi tên vai phụ trách và kết quả cần giao cho từng thẻ.',
      },
      {
        title: 'Xử lý công việc bị chặn',
        example:
          'Nếu chưa có số liệu để vẽ biểu đồ, ghi rõ dữ liệu nào còn thiếu và nhờ người phụ trách phản hồi. Chuyển sang việc độc lập trong khi chờ.',
        practice:
          'Gắn trạng thái Chờ cho một thẻ giả lập và viết thông tin người nhận cần đọc để gỡ vướng.',
      },
    ],
    question: 'Một thẻ bị chặn nên ghi thêm điều gì?',
    choices: [
      'Điều kiện đang thiếu và việc cần hỗ trợ',
      'Một biểu tượng trang trí',
      'Tên tất cả thành viên',
    ],
    answer: 0,
  },
  {
    title: 'Làm quen với HTML và trang web',
    shortTitle: 'HTML cơ bản',
    description: 'Tổ chức tiêu đề, đoạn văn và liên kết trên một trang giới thiệu đơn giản.',
    lessons: [
      {
        title: 'Tổ chức nội dung bằng tiêu đề',
        example:
          'Dùng <h1> cho tiêu đề trang và <h2> cho từng phần lớn. Dùng <p> cho đoạn văn và <ul> với <li> cho danh sách.',
        practice:
          'Soạn dàn ý HTML cho trang giới thiệu câu lạc bộ có hai phần và một danh sách hoạt động.',
      },
      {
        title: 'Tạo liên kết có nhãn rõ',
        example:
          'Liên kết <a href="/lich">Xem lịch sinh hoạt</a> giúp người đọc đoán đúng trang sẽ mở. Dùng Tab để kiểm tra có thể tới liên kết bằng bàn phím.',
        practice:
          'Tạo hai liên kết giả lập dẫn tới lịch và nội quy. Kiểm tra từng nhãn khi đọc tách riêng khỏi đoạn văn.',
      },
    ],
    question: 'Nhãn liên kết nào nói rõ đích đến nhất?',
    choices: ['Bấm vào đây', 'Xem lịch sinh hoạt', 'Đọc thêm'],
    answer: 1,
  },
];

export const extraCourses = topics.map((topic) => ({
  title: topic.title,
  shortTitle: topic.shortTitle,
  description: topic.description,
  requiresApproval: false,
  objectives: topic.lessons.map(({ title }) => title),
  modules: topic.lessons.map(({ title, example, practice }, index) => ({
    title: index === 0 ? 'Nền tảng' : 'Áp dụng và tự kiểm tra',
    lessons: [
      {
        title,
        content: `### Ví dụ\n${example}\n\n### Thực hành\n${practice}\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.`,
      },
    ],
  })),
  questions: [
    { statement: topic.question, choices: [...topic.choices], correctChoice: topic.answer },
  ],
}));
