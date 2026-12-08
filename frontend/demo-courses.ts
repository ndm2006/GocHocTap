import type { TestQuestionDto } from './src/types/question';

interface DemoCourseContent {
  title: string;
  shortTitle: string;
  description: string;
  requiresApproval: boolean;
  objectives: string[];
  modules: { title: string; lessons: { title: string; content: string }[] }[];
  questions: Pick<TestQuestionDto, 'statement' | 'choices' | 'correctChoice'>[];
}

const credit =
  '\n\nNguồn và giấy phép\nNội dung, câu hỏi và số liệu minh họa do nhóm Góc Học Tập biên soạn cho bản demo.';

export const demoCourses: DemoCourseContent[] = [
  {
    title: 'Quản lý chi tiêu bằng bảng tính',
    shortTitle: 'Chi tiêu bằng bảng tính',
    description:
      'Tạo bảng theo dõi chi tiêu một tuần, tính tổng và đọc biểu đồ từ dữ liệu thực hành. Khoảng 35 phút.',
    requiresApproval: false,
    objectives: [
      'Lập bảng theo dõi chi tiêu một tuần',
      'Tính tổng và phân loại theo nhóm',
      'Đọc biểu đồ và chọn một khoản để điều chỉnh',
    ],
    modules: [
      {
        title: 'Từ số liệu đến quyết định',
        lessons: [
          {
            title: 'Tạo bảng chi tiêu một tuần',
            content:
              'Mục tiêu\nTạo bảng mà bạn có thể cập nhật mỗi ngày. Mỗi dòng đại diện cho một khoản chi.\n\nLàm theo mẫu\nTải tệp CSV bên dưới và mở bằng ứng dụng bảng tính. Bảng gồm bốn cột: ngày, khoản chi, nhóm và số tiền. Cột số tiền dùng đơn vị đồng. Nhập 25000, sau đó định dạng tiền tệ ở ứng dụng bảng tính.\n\nThực hành\nThêm một khoản đi xe buýt 10000 đồng vào dòng mới. Lọc cột nhóm để chỉ hiện các khoản Đi lại. Đối chiếu xem cả khoản vừa nhập lẫn khoản xe buýt có sẵn đều xuất hiện.' +
              credit,
          },
          {
            title: 'Tính tổng theo nhóm',
            content:
              'Mục tiêu\nDùng SUM để tính tổng và SUMIF để tính số tiền của từng nhóm.\n\nVí dụ với tệp mẫu gốc\n=SUM(D2:D6) cho tổng 120000 đồng. =SUMIF(C2:C6,"Ăn uống",D2:D6) cho 60000 đồng. Một số thiết lập vùng dùng dấu chấm phẩy để ngăn cách đối số.\n\nThực hành\nTính tổng nhóm Đi lại từ tệp mẫu gốc. Kết quả đối chiếu là 25000 đồng. Nếu đã thêm dòng mới ở bài trước, hãy mở rộng phạm vi đến D7 và so sánh kết quả.' +
              credit,
          },
          {
            title: 'Đọc biểu đồ và điều chỉnh ngân sách',
            content:
              'Mục tiêu\nSo sánh tổng tiền của từng nhóm và chọn một điều chỉnh cụ thể.\n\nThực hành\nTạo bảng tổng hợp gồm Ăn uống (60000), Đi lại (25000) và Học tập (35000). Chọn hai cột rồi chèn biểu đồ cột. Đặt tiêu đề «Chi tiêu một tuần» và ghi đơn vị đồng.\n\nTình huống\nNếu đặt giới hạn 110000 đồng, bạn cần giảm 10000 đồng từ tổng 120000. Thử giảm một khoản ăn uống từ 35000 xuống 25000, rồi kiểm tra lại tổng và chiều cao cột trên biểu đồ.' +
              credit,
          },
        ],
      },
    ],
    questions: [
      {
        statement: 'Mỗi dòng trong bảng mẫu đại diện cho điều gì?',
        choices: ['Một khoản chi', 'Một nhóm chi', 'Tổng của cả tuần'],
        correctChoice: 0,
      },
      {
        statement: 'Hàm nào tính tổng tiền riêng cho nhóm Ăn uống?',
        choices: ['COUNT', 'SUMIF', 'MAX'],
        correctChoice: 1,
      },
      {
        statement: 'Để giảm từ 120.000 đồng xuống 110.000 đồng, cần giảm bao nhiêu?',
        choices: ['5.000 đồng', '20.000 đồng', '10.000 đồng'],
        correctChoice: 2,
      },
    ],
  },
  {
    title: 'Thực hành lập ngân sách tháng',
    shortTitle: 'Lập ngân sách tháng',
    description:
      'Lập kế hoạch theo tháng với một bộ số liệu giả lập và cân đối lại khi xuất hiện khoản chi mới. Khoảng 25 phút.',
    requiresApproval: true,
    objectives: [
      'Lập bảng ngân sách tháng từ số liệu giả lập',
      'Tính chênh lệch và điều chỉnh dự toán',
    ],
    modules: [
      {
        title: 'Dự toán và theo dõi',
        lessons: [
          {
            title: 'Lập dự toán theo nhóm',
            content:
              'Tình huống\nBạn có 600000 đồng để phân bổ cho một tháng giả lập. Dự kiến dùng 240000 đồng cho ăn uống, 150000 đồng cho đi lại, 110000 đồng cho học tập và 100000 đồng dự phòng.\n\nThực hành\nTạo bảng gồm nhóm, dự toán, thực chi và chênh lệch. Nhập bốn nhóm, tính tổng dự toán rồi đối chiếu với số tiền đầu tháng.' +
              credit,
          },
          {
            title: 'Xử lý khi chi phí thay đổi',
            content:
              'Tình huống\nCuối tháng, thực chi cho Đi lại là 180000 đồng. Công thức chênh lệch = dự toán − thực chi cho kết quả −30000 đồng.\n\nThực hành\nDùng 30000 đồng từ quỹ dự phòng để bù khoản tăng. Kiểm tra quỹ còn 70000 đồng và tổng mức phân bổ vẫn là 600000 đồng.' +
              credit,
          },
        ],
      },
    ],
    questions: [
      {
        statement: 'Đi lại thực chi 180.000 đồng với dự toán 150.000 đồng. Đã vượt bao nhiêu?',
        choices: ['30.000 đồng', '70.000 đồng', '150.000 đồng'],
        correctChoice: 0,
      },
      {
        statement: 'Sau khi lấy 30.000 đồng từ quỹ 100.000 đồng, còn bao nhiêu?',
        choices: ['30.000 đồng', '70.000 đồng', '130.000 đồng'],
        correctChoice: 1,
      },
    ],
  },
];

export const spendingCsv =
  '\uFEFFNgày,Khoản chi,Nhóm,Số tiền\r\n2026-01-05,Bữa trưa,Ăn uống,35000\r\n2026-01-06,Xe buýt,Đi lại,10000\r\n2026-01-07,Sổ tay,Học tập,35000\r\n2026-01-08,Bữa sáng,Ăn uống,25000\r\n2026-01-09,Vé xe,Đi lại,15000\r\n';
