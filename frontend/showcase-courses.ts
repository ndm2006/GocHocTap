import { htmlWorkshops, spreadsheetWorkshops } from './showcase-workshops.ts';

const calcGuide = 'https://books.libreoffice.org/en/GS262/GS26203-GettingStartedWithCalc.html';
const statsGuide = 'https://openstax.org/books/introductory-statistics/pages/2-chapter-review';
const htmlGuide =
  'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content';
const linksGuide =
  'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Creating_links';

const reference = (name: string, url: string) =>
  '\n\n### Nguồn đọc thêm\n[' +
  name +
  '](' +
  url +
  ')\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.';

export const showcaseCourses = [
  {
    title: 'Quản lý chi tiêu bằng bảng tính',
    shortTitle: 'Chi tiêu bằng bảng tính',
    description:
      'Dành cho người mới · Khoảng 2 giờ thực hành. Từ bảng chi tiêu tuần đến báo cáo một tháng với 24 giao dịch, dự toán và bảng tổng hợp.',
    requiresApproval: false,
    objectives: [
      'Làm sạch bảng dữ liệu',
      'Tổng hợp theo nhóm với SUMIF',
      'Giải thích một điều chỉnh dựa trên biểu đồ',
      'Đối chiếu và lập dự toán tháng sau bằng dữ liệu giao dịch',
    ],
    modules: [
      {
        title: 'Chuẩn bị và kiểm tra dữ liệu',
        lessons: [
          {
            title: 'Tạo bảng chi tiêu một tuần',
            content:
              `### Sản phẩm bạn sẽ làm
Một bảng tính có nhật ký chi tiêu, bảng tổng hợp và một biểu đồ. Dùng LibreOffice Calc, Excel hoặc Google Sheets.

### Nhập dữ liệu
Tải CSV mẫu hoặc nhập bảng dưới đây. Mỗi dòng là một khoản chi. Cột số tiền chứa số nguyên theo đơn vị đồng.
[Tải bảng chi tiêu mẫu CSV](/materials/chi-tieu-mau.csv)

| Ngày | Khoản chi | Nhóm | Số tiền |
|---|---|---|---:|
| 05/01 | Bữa trưa | Ăn uống | 35000 |
| 06/01 | Xe buýt | Đi lại | 10000 |
| 07/01 | Sổ tay | Học tập | 35000 |
| 08/01 | Bữa sáng | Ăn uống | 25000 |
| 09/01 | Vé xe | Đi lại | 15000 |

### Thử và tự kiểm tra
Lọc nhóm Đi lại. Bảng còn hai khoản, tổng 25.000 đồng. Nếu một dòng bị thiếu, kiểm tra tên nhóm có khoảng trắng thừa hay khác dấu. Bỏ bộ lọc trước khi sang bài sau.` +
              reference('LibreOffice · Làm quen với Calc', calcGuide),
          },
          {
            title: 'Tính tổng theo nhóm',
            content:
              `### Tách nhật ký và bảng tổng hợp
Giữ nhật ký ở cột A–D. Đặt tên nhóm ở cột F và tính tổng nhóm tại G. Công thức tham chiếu tên nhóm để kéo xuống cho các dòng còn lại.

\`\`\`text
=SUM(D2:D6)
=SUMIF($C$2:$C$6,F2,$D$2:$D$6)
\`\`\`

### Đối chiếu trước khi vẽ biểu đồ
Tổng toàn tuần phải bằng 120.000 đồng. Tổng ba nhóm lần lượt là 60.000, 25.000 và 35.000 đồng. Tùy thiết lập vùng, ứng dụng có thể dùng dấu chấm phẩy để ngăn cách đối số.

### Thực hành
Thêm một khoản Đi lại 10.000 đồng ở dòng 7. Mở rộng cả hai vùng của SUMIF đến dòng 7. Tổng Đi lại là 35.000 đồng, tổng tuần là 130.000 đồng. Nếu chỉ mở rộng một vùng, sửa công thức rồi kiểm tra lại.` +
              reference('LibreOffice · Công thức và bảng dữ liệu trong Calc', calcGuide),
          },
        ],
      },
      {
        title: 'Trực quan hóa và quyết định',
        lessons: [
          {
            title: 'Đọc biểu đồ và điều chỉnh ngân sách',
            content:
              `### Tạo biểu đồ
Quay về dữ liệu gốc 120.000 đồng. Chọn bảng tổng hợp ba nhóm, chèn biểu đồ cột và ghi đơn vị đồng trên trục giá trị. Bắt đầu trục ở 0 để chiều cao các cột phản ánh đúng tỷ lệ.

\`\`\`chart
Chi tiêu gốc theo nhóm (đồng)
Ăn uống|60000
Đi lại|25000
Học tập|35000
\`\`\`

### Bài thực hành cuối khóa
Giả sử giới hạn tuần là 110.000 đồng. Giữ nguyên chi phí đi lại và học tập. Chọn một khoản ăn uống có thể giảm, tạo cột số liệu “Sau điều chỉnh” và cập nhật biểu đồ.

### Kiểm tra sản phẩm
- Tổng dự kiến sau điều chỉnh bằng 110.000 đồng hoặc thấp hơn.
- Bảng và biểu đồ khớp nhau.
- Viết hai câu giải thích khoản thay đổi và lý do chọn khoản đó.

### Lời giải mẫu
Giảm bữa trưa từ 35.000 xuống 25.000 đồng. Khi đó nhóm Ăn uống còn 50.000 đồng và tổng tuần còn đúng 110.000 đồng. Đây là số liệu thực hành.` +
              reference('OpenStax · Dùng biểu đồ cột để so sánh nhóm', statsGuide),
          },
        ],
      },
      { title: 'Thực hành với 24 giao dịch một tháng', lessons: spreadsheetWorkshops },
    ],
    questions: [
      {
        statement: 'Bộ lọc Đi lại chỉ còn một dòng trong dữ liệu gốc. Bạn nên kiểm tra gì trước?',
        choices: [
          'Đổi loại biểu đồ',
          'Kiểm tra nhãn nhóm của từng dòng',
          'Đổi đơn vị của toàn bộ bảng',
        ],
        correctChoice: 1,
      },
      {
        statement:
          'Vì sao cả vùng nhóm và vùng số tiền đều phải mở rộng khi thêm khoản chi ở dòng 7?',
        choices: [
          'Để điều kiện và số tiền bao phủ cùng các khoản chi',
          'Để đổi cách định dạng tiền tệ',
          'Để sắp xếp các nhóm theo bảng chữ cái',
        ],
        correctChoice: 0,
      },
      {
        statement: 'Từ tổng 120.000 đồng, phương án nào đạt giới hạn 110.000 đồng?',
        choices: [
          'Đổi tên nhóm Ăn uống',
          'Tăng quỹ Đi lại 10.000 đồng',
          'Giảm một khoản ăn uống 10.000 đồng',
        ],
        correctChoice: 2,
      },
      {
        statement:
          'Biểu đồ cho thấy nhóm Ăn uống 60.000 đồng và Đi lại 25.000 đồng. Chênh lệch bao nhiêu?',
        choices: ['25.000 đồng', '35.000 đồng', '85.000 đồng'],
        correctChoice: 1,
      },
    ],
  },
  {
    title: 'Làm quen với HTML và trang web',
    shortTitle: 'HTML cơ bản',
    description:
      'Dành cho người mới · Khoảng 2 giờ thực hành. Xây site câu lạc bộ hai trang có lịch, biểu mẫu minh họa và bố cục dùng được trên điện thoại.',
    requiresApproval: false,
    objectives: [
      'Viết tài liệu HTML có cấu trúc',
      'Đặt liên kết và văn bản thay thế',
      'Tự kiểm tra trang trên trình duyệt',
      'Xây và kiểm tra biểu mẫu, điều hướng bàn phím và bố cục hẹp',
    ],
    modules: [
      {
        title: 'Tạo trang từ một tệp trống',
        lessons: [
          {
            title: 'Tạo tài liệu HTML và mở trong trình duyệt',
            content:
              `### Sản phẩm bạn sẽ làm
Một trang giới thiệu câu lạc bộ với mô tả, lịch sinh hoạt và liên kết đăng ký thử. Chỉ cần trình soạn thảo văn bản và trình duyệt.

\`\`\`html
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Câu lạc bộ Đọc sách</title>
  </head>
  <body>
    <main>
      <h1>Câu lạc bộ Đọc sách</h1>
      <p>Mỗi tháng chọn một cuốn sách để thảo luận.</p>
    </main>
  </body>
</html>
\`\`\`

### Thử trong trình duyệt
Lưu thành index.html rồi mở tệp. Đổi nội dung thẻ title, tải lại và quan sát tên tab. Đổi h1 rồi tải lại để thấy tiêu đề hiện trên trang thay đổi ở đâu.` +
              reference('MDN · Tổ chức nội dung với HTML', htmlGuide),
          },
          {
            title: 'Đặt tiêu đề, danh sách và liên kết có ý nghĩa',
            content:
              `### Chia trang thành phần
Thêm hai mục h2 “Lịch sinh hoạt” và “Liên hệ”. Dưới lịch sinh hoạt, thêm ul chứa hai li. Dưới mục liên hệ, tạo liên kết nội trang từ phần đầu trang đến id="lien-he".

\`\`\`html
<a href="#lien-he">Xem cách liên hệ câu lạc bộ</a>
<h2 id="lien-he">Liên hệ</h2>
<p>Gặp ban tổ chức tại thư viện sau buổi sinh hoạt.</p>
\`\`\`

### Thực hành
Dùng phím Tab để lấy tiêu điểm vào liên kết, rồi Enter để mở mục cần đến. Đọc riêng nội dung của liên kết và kiểm tra bạn có đoán được nó dẫn đến đâu.` +
              reference('MDN · Tạo liên kết', linksGuide),
          },
        ],
      },
      {
        title: 'Kiểm tra và bàn giao',
        lessons: [
          {
            title: 'Rà trang bằng bàn phím và màn hình hẹp',
            content:
              `### Bài thực hành cuối khóa
Hoàn thiện trang với một h1, hai mục h2, danh sách lịch và một liên kết nội trang. Nếu tự chụp ảnh phù hợp, thêm ảnh cùng thư mục và mô tả alt ngắn về thông tin ảnh truyền đạt. Có thể bỏ ảnh nếu trang vẫn đủ nội dung.

### Kiểm tra sản phẩm
- Tiêu đề tab và tiêu đề trang đúng vai trò.
- Liên kết bằng phím Tab và Enter đưa tới phần Liên hệ.
- Thu hẹp cửa sổ trình duyệt. Nội dung vẫn đọc được và không cần kéo ngang.
- Tắt ảnh hoặc đổi tạm tên tệp ảnh. Thông tin cần thiết vẫn có trên trang.

### Nâng cấp trong 10 phút
Tạo tệp lich.html riêng và liên kết từ index.html. Kiểm tra đường dẫn tương đối hoạt động khi di chuyển cả thư mục sang vị trí khác.` +
              reference('MDN · Tổ chức nội dung với HTML', htmlGuide),
          },
        ],
      },
      { title: 'Hoàn thiện và kiểm thử website hai trang', lessons: htmlWorkshops },
    ],
    questions: [
      {
        statement: 'Bạn muốn đổi nội dung hiển thị trên tab trình duyệt. Sửa phần tử nào?',
        choices: ['title', 'h1', 'main'],
        correctChoice: 0,
      },
      {
        statement: 'Đích của liên kết href="#lien-he" cần có thuộc tính nào?',
        choices: ['class="lien-he"', 'alt="lien-he"', 'id="lien-he"'],
        correctChoice: 2,
      },
      {
        statement: 'Cách tổ chức đúng cho tên câu lạc bộ và hai mục chính là gì?',
        choices: [
          'Dùng h2 cho tất cả',
          'Dùng h1 cho tên trang, h2 cho hai mục',
          'Dùng p và b để tạo ba tiêu đề',
        ],
        correctChoice: 1,
      },
      {
        statement: 'Thao tác nào kiểm tra người dùng bàn phím mở được liên kết?',
        choices: ['Bấm đúp chuột', 'Thu nhỏ phông chữ', 'Dùng Tab đến liên kết rồi nhấn Enter'],
        correctChoice: 2,
      },
    ],
  },
];
