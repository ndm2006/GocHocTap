const calc = 'https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html';
const formulas = 'https://books.libreoffice.org/en/CG248/CG24809-FormulasAndFunctions.html';
const html =
  'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content';
const a11y =
  'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML';

export const spreadsheetWorkshops = [
  {
    title: 'Nhập CSV đúng kiểu và đối chiếu dữ liệu',
    content: `### Kết quả cần đạt
Bạn sẽ nhập một tháng dữ liệu, giữ một bản gốc và xác nhận ngày cũng như số tiền được Calc nhận đúng kiểu. Một cột trông giống số vẫn có thể là văn bản. Khi đó phép cộng và bảng tổng hợp dễ bỏ sót dòng.

[Tải bộ dữ liệu một tháng gồm 24 giao dịch](/materials/chi-tieu-thang-01.csv)

### Làm theo từng bước
1. Mở CSV bằng Calc. Chọn UTF-8, dấu phẩy và xem trước năm cột Ngày, Mã, Mô tả, Nhóm, Số tiền. Chọn kiểu ngày YMD cho cột đầu nếu cần. Định dạng ngày theo ý muốn sau khi nhập.
2. Lưu dưới dạng ODS. Đặt tên trang đầu là Goc, nhân bản thành GiaoDich và chỉ chỉnh sửa trang đã nhân bản. Giữ mã giao dịch để truy vết.
3. Ở ô ngoài bảng, dùng SUM(E2:E25) và COUNT(E2:E25). Kết quả mong đợi là 1.895.000 đồng và 24. Định dạng tiền sau khi kiểm tra, giữ mỗi giá trị là số nguyên theo đồng.
4. Lọc theo nhóm và kiểm tra danh sách giá trị. Chuẩn hóa nhãn thành Ăn uống, Đi lại, Học tập, Sinh hoạt, Giải trí. Chọn cả bảng khi sắp xếp để tránh làm rời số tiền khỏi giao dịch.

### Tự kiểm tra kiểu dữ liệu
Trên một bản sao, thêm dấu nháy đơn trước số ở E2. COUNT giảm còn 23 và tổng giảm bằng số tiền dòng đó. Xóa ô thử, nhập lại số rồi đối chiếu tổng ban đầu. Nếu COUNT đúng nhưng tổng lệch, so từng hàng bằng mã giao dịch.

### Nguồn đọc thêm
[LibreOffice Help · Nhập, định dạng và sắp xếp dữ liệu](${calc})`,
  },
  {
    title: 'Viết công thức ngân sách có thể sao chép',
    content: `### Kết quả cần đạt
Bạn sẽ tạo bảng Dự chi gồm ba cột Nhóm, Ngân sách và Thực chi, cùng cột Còn lại. Đặt năm nhóm giống hệt trang GiaoDich. Chọn hạn mức lần lượt 850.000, 400.000, 350.000, 250.000 và 200.000 đồng.

### Công thức và cách đọc
Nếu tên nhóm nằm ở A2 trên trang tổng hợp, nhập ở C2 và kéo xuống C6. Tham chiếu $D$2:$D$25 giữ vùng nhóm giao dịch cố định. A2 là tham chiếu tương đối và chuyển thành A3 khi sao chép. Vùng số tiền phải bao phủ cùng tập dòng với vùng điều kiện.

\`\`\`text
=SUMIF(GiaoDich.$D$2:$D$25;A2;GiaoDich.$E$2:$E$25)
=B2-C2
=IF(D2<0;"Vượt";"Trong hạn mức")
\`\`\`

Các công thức dùng dấu chấm phẩy của Calc. Ứng dụng hoặc cấu hình vùng khác có thể dùng dấu phẩy và ký hiệu tham chiếu trang tính khác. Lưu số hạn mức trong ô thay vì viết vào từng công thức.

### Bài tập và lời giải
Tạo dòng tổng bằng SUM và tô màu có điều kiện khi cột Còn lại âm. Tổng ngân sách là 2.050.000 đồng. Tổng thực chi là 1.895.000, còn 155.000 toàn bảng. Dù tổng còn dư, Đi lại vẫn vượt 20.000 đồng. Viết một câu giải thích vì sao cần theo dõi cả hai mức.

### Nguồn đọc thêm
[LibreOffice Calc Guide · Công thức, hàm và địa chỉ ô](${formulas})`,
  },
  {
    title: 'Phân tích theo tuần bằng bảng tổng hợp',
    content: `### Đại lượng cần đo
Tổng theo nhóm trả lời tiền đi đâu. Tổng theo tuần cho thấy khi nào phát sinh nhiều khoản. Trong bài này dùng bốn khoảng 01–07, 08–14, 15–21 và 22–31 của tháng 1, theo ngày giao dịch. Khoảng cuối dài hơn nên chỉ so sánh tổng với điều kiện nêu rõ độ dài khoảng.

### Tạo bảng tổng hợp trong Calc
1. Thêm tiêu đề Tuần vào cột F của trang GiaoDich. Tại F2 nhập công thức dưới rồi sao chép xuống F25. Công thức chỉ dùng cho dữ liệu của tháng 1 trong bài tập.

\`\`\`text
=MIN(4;INT((DAY(A2)-1)/7)+1)
\`\`\`

2. Chọn vùng A1:F25 và chèn bảng tổng hợp từ vùng được chọn. Đặt Nhóm ở hàng, Tuần ở cột và Số tiền ở ô dữ liệu. Chọn phép Tổng thay cho Đếm nếu giao diện chọn Đếm.
3. Đặt kết quả ở trang mới. Kiểm tra tổng cuối bảng bằng SUM của cột nguồn. Một ô trống có thể chỉ nghĩa là nhóm ấy không có giao dịch trong tuần đó.

### Tự kiểm tra và diễn giải
Tổng Đi lại phải bằng 420.000 đồng. Tổng các hàng bằng 1.895.000 đồng. Tìm tuần cao nhất rồi trở về GiaoDich, lọc đúng tuần và tìm hai khoản đóng góp lớn. Khi nguồn thay đổi, làm mới bảng tổng hợp và kiểm tra lại phạm vi nguồn nếu bạn thêm dòng mới.

### Nguồn đọc thêm
[LibreOffice Help · Pivot Table](${calc})`,
  },
  {
    title: 'Lập báo cáo và dự toán tháng sau',
    content: `### Sản phẩm nộp
Tạo trang BáoCao gồm số thực chi, hạn mức toàn tháng, khoản vượt theo nhóm và biểu đồ cột. Giữ trang dữ liệu gốc, bảng dự chi và bảng tổng hợp trong cùng tệp. Nộp tệp hoặc liên kết theo chỉ dẫn của giảng viên. Dữ liệu bài này là giả lập.

### Từ dữ liệu đến hành động
1. Vẽ biểu đồ cột nhóm với hai chuỗi Ngân sách và Thực chi. Dùng cùng đơn vị đồng, trục bắt đầu từ 0, nhãn riêng cho mỗi chuỗi và không dùng hiệu ứng 3D.
2. Ghi dưới biểu đồ một nhận xét kèm số. Phân biệt nhận xét từ số liệu đã ghi với giả định tháng tới. Ví dụ, “Đi lại vượt hạn mức 20.000 đồng. Nếu khoản đi lại tháng sau vẫn giữ nguyên, cần dự toán 420.000 đồng cho nhóm này.”
3. Tạo cột Ngân sách tháng sau giữ tổng 2.050.000 đồng. Một đáp án là chuyển 20.000 từ Sinh hoạt sang Đi lại. Giải thích chi phí đánh đổi và vì sao cần kiểm tra lại hóa đơn tháng tới.

### Tự chấm theo thang 10
Hai điểm cho dữ liệu đúng kiểu và đủ 24 khoản, ba điểm cho công thức cùng tổng đối chiếu, hai điểm cho biểu đồ dễ đọc và ba điểm cho một phương án ngân sách có số liệu cùng lý do. Đối chiếu ba tổng trước khi bàn giao. Bảng giao dịch, bảng theo nhóm và bảng tổng hợp phải khớp 1.895.000 đồng.

### Nguồn đọc thêm
[LibreOffice Help · Tạo và chỉnh biểu đồ](${calc})`,
  },
];

export const htmlWorkshops = [
  {
    title: 'Ngữ nghĩa, vùng điều hướng và cấu trúc nhiều trang',
    content: `### Kết quả cần đạt
Bạn sẽ biến bản giới thiệu một trang thành site nhỏ với trang chính và lịch sinh hoạt. Mỗi trang có tiêu đề riêng, vùng nội dung chính và liên kết qua lại. Dùng HTML ngữ nghĩa để trình duyệt và công nghệ hỗ trợ nhận biết chức năng của từng vùng.

### Cài khung trang
Đặt index.html và lich.html cùng thư mục. Dùng header cho phần giới thiệu đầu trang, nav cho nhóm liên kết chính, main cho nội dung riêng của trang và footer cho thông tin cuối trang. Trên lich.html, đánh dấu liên kết Lịch sinh hoạt là trang hiện tại.

\`\`\`html
<a href="#noi-dung">Đến nội dung chính</a>
<header><p>Câu lạc bộ Đọc sách</p></header>
<nav aria-label="Điều hướng chính">
  <a href="index.html">Trang chủ</a>
  <a href="lich.html" aria-current="page">Lịch sinh hoạt</a>
</nav>
<main id="noi-dung">
  <h1>Lịch sinh hoạt</h1>
  <h2>Tháng 1</h2>
  <p>Buổi thảo luận diễn ra ở thư viện.</p>
</main>
\`\`\`

### Thử và chẩn đoán
Đổi tên cả thư mục rồi mở lại index.html. Hai liên kết vẫn hoạt động vì dùng đường dẫn tương đối. Đổi tạm lich.html thành Lich.html và sửa lại cho khớp chính xác, vì nhiều máy chủ phân biệt chữ hoa và chữ thường. Dùng Tab và Enter trên liên kết đến nội dung chính, kiểm tra con trỏ và phần hiển thị chuyển về main.

### Nguồn đọc thêm
[MDN · Structuring content with HTML](${html})`,
  },
  {
    title: 'Hình ảnh, bảng lịch và nội dung dễ tiếp cận',
    content: `### Chọn cấu trúc theo ý nghĩa
Dùng danh sách nếu chỉ liệt kê các buổi. Dùng bảng khi mỗi buổi có các trường cố định như ngày, chủ đề và địa điểm. Thêm caption để mô tả bảng và th scope="col" cho nhãn cột. Giữ bảng đơn giản để dễ đọc trên màn hình hẹp.

\`\`\`html
<table>
  <caption>Lịch đọc tháng 1</caption>
  <thead><tr><th scope="col">Ngày</th><th scope="col">Chủ đề</th></tr></thead>
  <tbody><tr><td>12/01</td><td>Kể về cuốn sách gần đây</td></tr></tbody>
</table>
\`\`\`

### Viết văn bản thay thế theo mục đích
Với ảnh cung cấp thông tin, alt mô tả điều người đọc cần biết trong ngữ cảnh. Ảnh chụp lối vào dùng để chỉ đường có thể ghi “Lối vào thư viện ở bên cạnh cầu thang”. Ảnh trang trí cạnh nội dung đã đầy đủ dùng alt="". Dùng ảnh tự tạo hoặc ảnh có quyền sử dụng và lưu thông tin tác giả nếu giấy phép yêu cầu.

### Bài tập và kiểm tra
Thêm hai lịch có chủ đề khác nhau, mở trang và đọc riêng hàng tiêu đề để kiểm tra mỗi cột có tên rõ. Mở Developer Tools, tạm đổi src của ảnh để gây lỗi tải rồi kiểm tra alt và nội dung xung quanh vẫn đủ để tìm địa điểm. Nếu thêm ảnh làm bố cục tràn, thử CSS của bài tiếp theo.

### Nguồn đọc thêm
[MDN · HTML và khả năng tiếp cận](${a11y})`,
  },
  {
    title: 'Tạo biểu mẫu có nhãn và dùng được bằng bàn phím',
    content: `### Thiết kế nguyên mẫu đăng ký
Biểu mẫu cần tên, email và buổi muốn tham gia. Dùng dữ liệu giả khi thử. Bài này kiểm tra giao diện và ràng buộc của trình duyệt. Bản tĩnh chưa có máy chủ tiếp nhận dữ liệu.

\`\`\`html
<form aria-describedby="huong-dan">
  <p id="huong-dan">Biểu mẫu minh họa. Dùng tên và email giả.</p>
  <p><label for="ten">Họ và tên (bắt buộc)</label><br>
    <input id="ten" type="text" required></p>
  <p><label for="email">Email (bắt buộc)</label><br>
    <input id="email" type="email" required></p>
  <p><label for="buoi">Chọn buổi</label><br>
    <select id="buoi"><option>12/01</option><option>26/01</option></select></p>
  <button type="submit">Thử kiểm tra biểu mẫu</button>
</form>
\`\`\`

Các ô trong nguyên mẫu cố ý không có thuộc tính name để trình duyệt không đưa giá trị nhập vào URL. Khi thực sự kết nối máy chủ, bổ sung name, action, method phù hợp và kiểm tra lại dữ liệu ở máy chủ.

### Thử ba tình huống
Dùng Tab để đi lần lượt qua các ô, bấm nhãn bằng chuột và kiểm tra con trỏ vào đúng ô. Gửi khi bỏ trống tên rồi thử email abc để xem thông báo xác thực. Cuối cùng dùng email mau@example.org. Khi đó trình duyệt chấp nhận biểu mẫu, trang có thể tải lại và không lưu dữ liệu đăng ký.

### Nguồn đọc thêm
[MDN · Forms and buttons in HTML](${html}/HTML_forms)`,
  },
  {
    title: 'CSS cho màn hình hẹp và kiểm tra trước khi bàn giao',
    content: `### CSS tối thiểu cho hai trang
Tạo styles.css cạnh hai tệp HTML. Trong head của mỗi trang, thêm <link rel="stylesheet" href="styles.css"> và giữ thẻ viewport. Quy tắc dưới để chiều rộng theo cửa sổ, giới hạn độ dài dòng và đánh dấu vị trí bàn phím rõ ràng.

\`\`\`css
* { box-sizing: border-box; }
body { margin: 0; color: #17223a; background: #fff; font: 1rem/1.6 system-ui; }
header, nav, main, footer { max-width: 56rem; margin-inline: auto; padding: 1rem; }
img { max-width: 100%; height: auto; }
nav { display: flex; flex-wrap: wrap; gap: 1rem; }
a { color: #12417a; }
:focus-visible { outline: 3px solid #12417a; outline-offset: 3px; }
input, select { max-width: 100%; font: inherit; }
\`\`\`

### Ma trận kiểm tra
| Tình huống | Thao tác | Kết quả mong đợi |
|---|---|---|
| Màn hình 320 px | Chọn chế độ thiết bị và cuộn hết trang | Văn bản, ảnh và điều hướng nằm trong khung |
| Bàn phím | Tab qua liên kết, ô nhập và nút | Thấy chỉ báo và thao tác được |
| HTML | Dán từng tệp vào Nu Html Checker | Sửa lỗi cấu trúc trước khi nộp |
| Đường dẫn | Di chuyển cả thư mục và mở lại | Hai trang, CSS và ảnh vẫn tải |

### Sản phẩm và thang tự chấm
Bàn giao hai trang và một stylesheet. Ghi lại các kết quả kiểm tra cùng một lỗi bạn đã sửa. Chấm 3 điểm cho cấu trúc, 2 cho liên kết và tài nguyên, 3 cho bàn phím cùng nhãn và 2 cho bố cục hẹp cùng bằng chứng kiểm tra.

### Nguồn đọc thêm
[MDN · Responsive web design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)

[W3C · Nu Html Checker](https://validator.w3.org/nu/)`,
  },
];
