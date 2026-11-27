-- Catalog titles follow chapters 1–12 of https://fossbk-spec.github.io/ktpmud-book/syllabus.
SELECT set_config('gochoctap.teacher_emails', $setting$ ${teacherEmails} $setting$, true);

DO $seed$
DECLARE
    teacher_email TEXT := lower(btrim(split_part(current_setting('gochoctap.teacher_emails'), ',', 1)));
    teacher_id BIGINT;
    course_id BIGINT;
    module_id BIGINT;
    lesson_id BIGINT;
    quiz_id BIGINT;
    course_number INTEGER := 0;
    module_order INTEGER;
    lesson_order INTEGER;
    question_order INTEGER;
    course_data JSONB;
    module_data JSONB;
    lesson_data JSONB;
    question_data JSONB;
    catalog CONSTANT JSONB := $catalog$
[
  {
    "title": "Tổng Quan KTPM Ứng Dụng & SDLC",
    "description": "Nhận diện các giai đoạn phát triển phần mềm và chọn cách tổ chức dự án theo bối cảnh.",
    "modules": [
      {
        "title": "Vòng đời phần mềm",
        "lessons": [
          {
            "title": "Từ nhu cầu đến vận hành",
            "content": "Một hệ thống phần mềm đi qua các giai đoạn tìm hiểu nhu cầu, thiết kế, triển khai, kiểm thử và vận hành. Kết quả vận hành phản hồi cho lần lập kế hoạch tiếp theo."
          },
          {
            "title": "Sản phẩm của từng giai đoạn",
            "content": "Mỗi giai đoạn tạo ra đầu ra có thể kiểm tra. Ví dụ, yêu cầu có tiêu chí chấp nhận, thiết kế có quyết định và kiểm thử có bằng chứng hệ thống đáp ứng yêu cầu."
          }
        ]
      },
      {
        "title": "Lựa chọn quy trình",
        "lessons": [
          {
            "title": "Waterfall và lặp",
            "content": "Quy trình tuần tự có ích khi yêu cầu ổn định. Quy trình lặp giúp học hỏi khi nhu cầu còn thay đổi bằng cách giao từng phần có giá trị."
          },
          {
            "title": "Định nghĩa hoàn thành",
            "content": "Nhóm thống nhất điều kiện để một công việc được coi là hoàn thành, ví dụ đã được xem xét, kiểm thử và tích hợp."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Kết quả vận hành được dùng để làm gì?",
        "choices": [
          "Chỉ lưu nhật ký",
          "Điều chỉnh kế hoạch tiếp theo",
          "Bỏ qua kiểm thử"
        ],
        "correctChoice": 1
      },
      {
        "statement": "Định nghĩa hoàn thành giúp nhóm thống nhất điều gì?",
        "choices": [
          "Tiêu chí để công việc được chấp nhận",
          "Tất cả công việc phải có cùng thời lượng",
          "Mỗi thành viên tự chọn cách chấm"
        ],
        "correctChoice": 0
      }
    ]
  },
  {
    "title": "Yêu Cầu & Thiết Kế C4 Model",
    "description": "Ghi yêu cầu có thể nghiệm thu và diễn đạt kiến trúc bằng các sơ đồ C4.",
    "modules": [
      {
        "title": "Phân tích yêu cầu",
        "lessons": [
          {
            "title": "Yêu cầu chức năng và chất lượng",
            "content": "Yêu cầu chức năng mô tả hệ thống làm gì. Yêu cầu chất lượng mô tả điều kiện như thời gian phản hồi hoặc độ sẵn sàng có thể đo."
          },
          {
            "title": "Tiêu chí chấp nhận",
            "content": "Ghi tình huống, thao tác và kết quả quan sát được. Tiêu chí rõ giúp người kiểm thử và người dùng cùng xác nhận hành vi."
          }
        ]
      },
      {
        "title": "Mô hình C4",
        "lessons": [
          {
            "title": "Context và Container",
            "content": "Context chỉ ra hệ thống và các tương tác bên ngoài. Container tách các ứng dụng hoặc kho dữ liệu chạy độc lập trong hệ thống."
          },
          {
            "title": "Component và Code",
            "content": "Component giải thích cấu trúc bên trong một container. Mức Code đi vào lớp hoặc mô-đun và chỉ cần khi mức chi tiết đó giúp người đọc."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Sơ đồ nào thể hiện tác nhân bên ngoài?",
        "choices": [
          "Code",
          "Component",
          "Context"
        ],
        "correctChoice": 2
      },
      {
        "statement": "Yêu cầu chất lượng nào có thể đo được?",
        "choices": [
          "Giao diện tốt",
          "95% phản hồi dưới 500 ms trong điều kiện thử đã ghi",
          "Ứng dụng dễ chịu"
        ],
        "correctChoice": 1
      }
    ]
  },
  {
    "title": "OOP & Clean Code SOLID",
    "description": "Vận dụng đóng gói, đa hình và SOLID để tổ chức mã dễ thay đổi và kiểm thử.",
    "modules": [
      {
        "title": "Lập trình hướng đối tượng",
        "lessons": [
          {
            "title": "Đóng gói trạng thái",
            "content": "Một đối tượng bảo vệ bất biến của mình bằng giao diện rõ ràng. Người gọi yêu cầu hành vi qua phương thức mà không sửa trực tiếp trạng thái bên trong."
          },
          {
            "title": "Đa hình",
            "content": "Các kiểu khác nhau có thể cung cấp cùng một giao diện. Người gọi dựa vào hợp đồng giao diện để thay đổi triển khai."
          }
        ]
      },
      {
        "title": "Thiết kế SOLID",
        "lessons": [
          {
            "title": "Một lý do thay đổi",
            "content": "Nguyên tắc trách nhiệm đơn lẻ tập trung một mô-đun vào một nhóm lý do thay đổi. Tách theo trách nhiệm khi các quy tắc biến đổi độc lập."
          },
          {
            "title": "Đảo ngược phụ thuộc",
            "content": "Quy tắc nghiệp vụ gọi qua một hợp đồng, còn phần tích hợp triển khai hợp đồng. Cách này giúp thay hệ thống bên ngoài bằng đối tượng kiểm thử."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Đa hình cho phép mã gọi dựa vào điều gì?",
        "choices": [
          "Hợp đồng chung",
          "Tên lớp cụ thể duy nhất",
          "Tên tệp"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Theo đảo ngược phụ thuộc, nghiệp vụ phụ thuộc vào gì?",
        "choices": [
          "Cấu hình giao diện",
          "Chi tiết cơ sở dữ liệu",
          "Một hợp đồng trừu tượng"
        ],
        "correctChoice": 2
      }
    ]
  },
  {
    "title": "Design Patterns Thực Chiến",
    "description": "Chọn mẫu thiết kế phù hợp dựa trên điểm thay đổi thực tế.",
    "modules": [
      {
        "title": "Mẫu khởi tạo và cấu trúc",
        "lessons": [
          {
            "title": "Factory",
            "content": "Factory gom quyết định tạo đối tượng. Mã gọi giao việc chọn kiểu hoặc tham số khởi tạo cho một đầu mối."
          },
          {
            "title": "Adapter",
            "content": "Adapter chuyển giao diện hiện có sang hợp đồng phía gọi cần. Dùng khi hai phần cần phối hợp nhưng giao diện khác nhau."
          }
        ]
      },
      {
        "title": "Mẫu hành vi",
        "lessons": [
          {
            "title": "Strategy",
            "content": "Strategy đóng gói các thuật toán có thể thay thế được. Ví dụ, chức năng tính phí chọn một chiến lược theo nhóm khách hàng."
          },
          {
            "title": "Observer",
            "content": "Observer cho phép đối tượng đăng ký nhận sự kiện. Cần quy định cách xử lý lỗi và vòng đời đăng ký để tránh tác dụng phụ khó theo dõi."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Mẫu nào nối hai giao diện không tương thích?",
        "choices": [
          "Observer",
          "Adapter",
          "Strategy"
        ],
        "correctChoice": 1
      },
      {
        "statement": "Mẫu nào phù hợp khi đổi thuật toán tính phí?",
        "choices": [
          "Strategy",
          "Factory",
          "Adapter"
        ],
        "correctChoice": 0
      }
    ]
  },
  {
    "title": "Agile Project & DevSecOps",
    "description": "Lập kế hoạch theo giá trị và tích hợp phản hồi, kiểm thử và bảo mật vào luồng giao hàng.",
    "modules": [
      {
        "title": "Quản lý Agile",
        "lessons": [
          {
            "title": "Backlog theo giá trị",
            "content": "Backlog liệt kê công việc theo thứ tự ưu tiên. Nhóm làm rõ giá trị, độ rủi ro và phụ thuộc trước khi chọn việc cho vòng lặp."
          },
          {
            "title": "Review và retrospective",
            "content": "Review thu phản hồi về sản phẩm đã làm. Retrospective xem cách nhóm phối hợp và chọn một cải tiến có thể kiểm chứng."
          }
        ]
      },
      {
        "title": "Thực hành DevSecOps",
        "lessons": [
          {
            "title": "Tích hợp kiểm tra sớm",
            "content": "Kiểm tra chất lượng và bảo mật trong pipeline giúp phát hiện vấn đề ngay khi thay đổi nhỏ. Kết quả kiểm tra cần gắn với người xử lý."
          },
          {
            "title": "Quản lý cấu hình triển khai",
            "content": "Tách bí mật khỏi mã nguồn. Phân quyền theo nhu cầu và ghi lại phiên bản ứng dụng được triển khai để truy vết."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Retrospective tập trung vào điều gì?",
        "choices": [
          "Cách làm việc của nhóm",
          "Chỉ trình diễn tính năng",
          "Ghi lại danh mục khách hàng"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Cấu hình bí mật nên được lưu ở đâu?",
        "choices": [
          "Trong mã nguồn",
          "Trong bundle trình duyệt",
          "Trong kho bí mật hoặc biến môi trường được cấp quyền"
        ],
        "correctChoice": 2
      }
    ]
  },
  {
    "title": "Microservices & EDA Architecture",
    "description": "Phân chia mô-đun theo nghiệp vụ và thiết kế giao tiếp bất đồng bộ có thể phục hồi.",
    "modules": [
      {
        "title": "Biên dịch vụ",
        "lessons": [
          {
            "title": "Sở hữu dữ liệu",
            "content": "Dịch vụ chịu trách nhiệm cho dữ liệu và quy tắc của miền mình. Dịch vụ khác lấy dữ liệu qua hợp đồng công khai thay vì ghi trực tiếp."
          },
          {
            "title": "Chi phí phân tán",
            "content": "Dịch vụ có thể phát hành độc lập, nhưng giao tiếp mạng, giám sát và nhất quán dữ liệu phức tạp hơn. Chọn theo nhu cầu vận hành."
          }
        ]
      },
      {
        "title": "Kiến trúc sự kiện",
        "lessons": [
          {
            "title": "Sự kiện nghiệp vụ",
            "content": "Sự kiện mô tả điều đã xảy ra. Bên phát thông báo sự kiện, bên nhận quyết định xử lý theo nhu cầu của mình."
          },
          {
            "title": "Xử lý lặp an toàn",
            "content": "Một thông điệp có thể đến nhiều lần. Lưu mã định danh sự kiện đã xử lý giúp tác vụ lặp cho cùng kết quả."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Sự kiện nghiệp vụ mô tả điều gì?",
        "choices": [
          "Điều đã xảy ra",
          "Tên máy chủ",
          "Mật khẩu kết nối"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Khi thông điệp có thể đến hai lần, làm gì để tránh xử lý trùng?",
        "choices": [
          "Tăng số kết nối",
          "Đánh dấu mã định danh đã xử lý",
          "Sắp xếp theo tên tệp"
        ],
        "correctChoice": 1
      }
    ]
  },
  {
    "title": "Kiểm Thử Tự Động & CI/CD",
    "description": "Viết kiểm thử theo hành vi và xác định các bước của pipeline tích hợp và phát hành.",
    "modules": [
      {
        "title": "Thiết kế kiểm thử",
        "lessons": [
          {
            "title": "Kiểm thử đơn vị",
            "content": "Kiểm tra một quy tắc với đầu vào và đầu ra rõ ràng. Tập trung vào hành vi công khai để kiểm thử bền khi mã bên trong thay đổi."
          },
          {
            "title": "Kiểm thử tích hợp",
            "content": "Kiểm thử tích hợp xác nhận các thành phần hợp tác thật, ví dụ API ghi và đọc cùng một cơ sở dữ liệu theo ràng buộc khóa ngoại."
          }
        ]
      },
      {
        "title": "Pipeline và phát hành",
        "lessons": [
          {
            "title": "CI và phản hồi",
            "content": "Mỗi thay đổi chạy kiểm tra tự động. Lỗi phải hiển thị đủ thông tin để tìm bước thất bại và tái hiện trên máy phát triển."
          },
          {
            "title": "Phát hành có thể quay lại",
            "content": "Gắn phiên bản cho gói phát hành và chuẩn bị cách trở lại phiên bản đã kiểm tra nếu số liệu vận hành cho thấy lỗi."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Kiểm thử nào phù hợp để kiểm tra API với DB thật?",
        "choices": [
          "Kiểm thử tích hợp",
          "Kiểm thử chính tả",
          "Kiểm thử một hàm thuần"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Pipeline nên làm gì khi kiểm thử bắt buộc thất bại?",
        "choices": [
          "Bỏ lỗi",
          "Tiếp tục triển khai",
          "Dừng bước phát hành và báo lỗi"
        ],
        "correctChoice": 2
      }
    ]
  },
  {
    "title": "Thiết Kế API & Dữ Liệu Lớn",
    "description": "Thiết kế hợp đồng API rõ ràng và chọn cách phân trang, lưu trữ theo mẫu truy vấn.",
    "modules": [
      {
        "title": "Hợp đồng API",
        "lessons": [
          {
            "title": "Tài nguyên và mã trạng thái",
            "content": "API mô tả tài nguyên bằng URL và chọn phương thức HTTP theo hành vi. Mã trạng thái giúp phía gọi phân biệt dữ liệu thiếu và lỗi quyền."
          },
          {
            "title": "Tiến hóa hợp đồng",
            "content": "Đánh giá người dùng API trước khi đổi trường hoặc ý nghĩa. Thay đổi tương thích dễ phát hành hơn khi hai phía có chu kỳ cập nhật khác nhau."
          }
        ]
      },
      {
        "title": "Xử lý tập dữ liệu lớn",
        "lessons": [
          {
            "title": "Phân trang ổn định",
            "content": "Chọn khóa sắp xếp và khóa phụ duy nhất. Khi dữ liệu thay đổi thường xuyên, con trỏ theo khóa giúp giảm trùng hoặc bỏ sót bản ghi."
          },
          {
            "title": "Chỉ mục theo truy vấn",
            "content": "Xem điều kiện lọc và sắp xếp để chọn chỉ mục. Đo thời gian đọc và chi phí ghi bằng tập dữ liệu đại diện."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Khóa phụ duy nhất giúp điều gì khi phân trang?",
        "choices": [
          "Giữ thứ tự ổn định khi khóa chính để sắp xếp bị trùng",
          "Tăng kích thước phản hồi",
          "Thay thế xác thực"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Tại sao cần đo cả chi phí ghi khi thêm chỉ mục?",
        "choices": [
          "Chỉ mục xóa hàng tự động",
          "Chỉ mục cần được cập nhật khi dữ liệu đổi",
          "Chỉ mục thay đổi định dạng JSON"
        ],
        "correctChoice": 1
      }
    ]
  },
  {
    "title": "KTPM Tăng Cường AI & LLM",
    "description": "Dùng LLM hỗ trợ kỹ thuật phần mềm với ngữ cảnh, đánh giá và bước kiểm tra của con người.",
    "modules": [
      {
        "title": "Tương tác với LLM",
        "lessons": [
          {
            "title": "Ngữ cảnh và định dạng",
            "content": "Nêu mục tiêu, thông tin đầu vào và dạng kết quả cần có. Chỉ cung cấp dữ liệu phù hợp với quyền sử dụng và mục đích."
          },
          {
            "title": "Truy xuất tri thức",
            "content": "Truy xuất đoạn tài liệu phù hợp để bổ sung ngữ cảnh. Ghi nguồn giúp người dùng kiểm tra câu trả lời."
          }
        ]
      },
      {
        "title": "Đánh giá đầu ra",
        "lessons": [
          {
            "title": "Bộ ví dụ đánh giá",
            "content": "Thu thập ví dụ đại diện gồm tình huống thường gặp và biên. Dùng cùng bộ ví dụ để so sánh thay đổi."
          },
          {
            "title": "Kiểm tra trước khi tích hợp",
            "content": "Khi LLM gợi ý mã hoặc phân tích, kiểm tra hợp đồng, chạy kiểm thử và đọc lại những chỗ có ảnh hưởng tới dữ liệu."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Truy xuất tri thức có tác dụng nào?",
        "choices": [
          "Xóa tài liệu",
          "Bổ sung ngữ cảnh có thể đối chiếu",
          "Thay việc đánh giá"
        ],
        "correctChoice": 1
      },
      {
        "statement": "Dùng gì để so sánh hai cách xử lý?",
        "choices": [
          "Các ví dụ đánh giá ổn định và tiêu chí chung",
          "Chỉ một ví dụ bất kỳ",
          "Số từ dài nhất"
        ],
        "correctChoice": 0
      }
    ]
  },
  {
    "title": "Vận Hành AI & MLOps",
    "description": "Quản lý phiên bản mô hình, kiểm tra dữ liệu và theo dõi hành vi sau triển khai.",
    "modules": [
      {
        "title": "Vòng đời mô hình",
        "lessons": [
          {
            "title": "Phiên bản và khả năng tái lập",
            "content": "Ghi phiên bản dữ liệu, cấu hình và mã huấn luyện. Các bản ghi đó cho phép so sánh kết quả và truy tìm nguyên nhân."
          },
          {
            "title": "Cổng kiểm tra mô hình",
            "content": "Kiểm tra chất lượng mô hình trên dữ liệu đánh giá và theo ngưỡng phù hợp với nghiệp vụ trước khi phát hành."
          }
        ]
      },
      {
        "title": "Theo dõi sau phát hành",
        "lessons": [
          {
            "title": "Biến đổi dữ liệu",
            "content": "Phân bố đầu vào có thể đổi theo thời gian. Theo dõi số liệu theo nhóm dữ liệu và điều tra các thay đổi có ảnh hưởng."
          },
          {
            "title": "Quay lại mô hình đã kiểm tra",
            "content": "Giữ gói và cấu hình cần để khôi phục phiên bản trước. Thử thủ tục quay lại trước khi gặp sự cố thật."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Để tái lập huấn luyện, cần lưu gì?",
        "choices": [
          "Chỉ tên mô hình",
          "Chỉ số ngày",
          "Phiên bản dữ liệu, cấu hình và mã"
        ],
        "correctChoice": 2
      },
      {
        "statement": "Theo dõi biến đổi dữ liệu giúp phát hiện gì?",
        "choices": [
          "Sự dịch chuyển phân bố đầu vào",
          "Tên miền mới",
          "Một lệnh Git sai"
        ],
        "correctChoice": 0
      }
    ]
  },
  {
    "title": "Bảo Mật, Tối Ưu & Observability",
    "description": "Xác định quyền truy cập, đo hiệu năng và điều tra lỗi bằng dữ liệu quan sát.",
    "modules": [
      {
        "title": "Quyền truy cập và hiệu năng",
        "lessons": [
          {
            "title": "Kiểm tra quyền ở máy chủ",
            "content": "Xác thực danh tính và kiểm tra quyền trên tài nguyên ở backend. Kiểm thử cả tình huống người dùng hợp lệ truy cập dữ liệu của người khác."
          },
          {
            "title": "Đo trước khi tối ưu",
            "content": "Chọn chỉ số đầu cuối như p95 và tìm bước chậm bằng dữ liệu thực nghiệm. Kiểm tra lại sau khi thay đổi để biết độ cải thiện."
          }
        ]
      },
      {
        "title": "Khả năng quan sát",
        "lessons": [
          {
            "title": "Logs, metrics và traces",
            "content": "Nhật ký mô tả sự kiện. Chỉ số phản ánh xu hướng. Vết truy cập liên kết từng bước của một yêu cầu qua các thành phần."
          },
          {
            "title": "Cảnh báo có hành động",
            "content": "Gắn cảnh báo với tác động đo được và hướng dẫn xử lý. Chọn ngưỡng hạn chế cảnh báo không có hành động."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Quyền sở hữu tài nguyên phải được kiểm tra ở đâu?",
        "choices": [
          "Chỉ ở CSS",
          "Tại backend",
          "Chỉ trong menu"
        ],
        "correctChoice": 1
      },
      {
        "statement": "Tín hiệu nào liên kết các bước của một request đi qua nhiều dịch vụ?",
        "choices": [
          "Trace",
          "Tên tệp ảnh",
          "Thông báo giao diện"
        ],
        "correctChoice": 0
      }
    ]
  },
  {
    "title": "Microfrontends & Đa Nền Tảng",
    "description": "Đánh giá cách chia ứng dụng frontend và duy trì trải nghiệm nhất quán trên nhiều nền tảng.",
    "modules": [
      {
        "title": "Tách phần frontend",
        "lessons": [
          {
            "title": "Biên tính năng",
            "content": "Chia frontend theo luồng hoặc miền nghiệp vụ nhằm giảm phụ thuộc giữa các nhóm. Xác định hợp đồng điều hướng và chia sẻ phiên."
          },
          {
            "title": "Tích hợp và chi phí",
            "content": "Cần theo dõi phụ thuộc trùng và lỗi tích hợp giữa các phần. So sánh mức độc lập khi triển khai với chi phí vận hành."
          }
        ]
      },
      {
        "title": "Tổ chức đa nền tảng",
        "lessons": [
          {
            "title": "Thiết kế thích ứng",
            "content": "Kiểm tra bố cục trên nhiều kích thước, khả năng dùng bàn phím và đọc trạng thái. Ưu tiên luồng người dùng hoàn thành nhiệm vụ."
          },
          {
            "title": "Chia sẻ quy tắc và bản địa hóa",
            "content": "Chia sẻ hợp đồng API, định dạng ngày và chuỗi giao diện có kiểm soát. Kiểm thử các quy ước theo từng môi trường hiển thị."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Microfrontends thường chia theo yếu tố nào?",
        "choices": [
          "Màu chữ",
          "Chỉ kích cỡ ảnh",
          "Biên tính năng hoặc miền nghiệp vụ"
        ],
        "correctChoice": 2
      },
      {
        "statement": "Kiểm thử đa nền tảng nên bao gồm gì?",
        "choices": [
          "Chỉ một độ rộng",
          "Kích thước màn hình và thao tác bàn phím",
          "Chỉ tên trình duyệt"
        ],
        "correctChoice": 1
      }
    ]
  }
]
$catalog$::JSONB;
BEGIN
    IF teacher_email = '' THEN
        RETURN;
    END IF;

    INSERT INTO users (email, display_name)
    VALUES (teacher_email, 'Giảng viên')
    RETURNING id INTO teacher_id;

    INSERT INTO user_role (user_id, role_name) VALUES (teacher_id, 'teacher');

    FOR course_data IN SELECT value FROM jsonb_array_elements(catalog) LOOP
        course_number := course_number + 1;
        INSERT INTO courses (title, description, is_published, author_id)
        VALUES (course_data->>'title', course_data->>'description', course_number < 12, teacher_id)
        RETURNING id INTO course_id;

        module_order := 0;
        FOR module_data IN SELECT value FROM jsonb_array_elements(course_data->'modules') LOOP
            INSERT INTO modules (course_id, title, "order")
            VALUES (course_id, module_data->>'title', module_order)
            RETURNING id INTO module_id;

            lesson_order := 0;
            FOR lesson_data IN SELECT value FROM jsonb_array_elements(module_data->'lessons') LOOP
                INSERT INTO lessons (module_id, title, lesson_type, "order")
                VALUES (module_id, lesson_data->>'title', 'blog', lesson_order)
                RETURNING id INTO lesson_id;
                INSERT INTO lesson_blogs (id, content) VALUES (lesson_id, lesson_data->>'content');
                lesson_order := lesson_order + 1;
            END LOOP;
            module_order := module_order + 1;
        END LOOP;

        INSERT INTO lessons (module_id, title, lesson_type, "order")
        VALUES (module_id, 'Quiz cuối khóa', 'test', lesson_order)
        RETURNING id INTO quiz_id;
        INSERT INTO lesson_tests (id, statement, course_id)
        VALUES (quiz_id, 'Chọn một đáp án đúng cho mỗi câu hỏi.', course_id);

        question_order := 0;
        FOR question_data IN SELECT value FROM jsonb_array_elements(course_data->'questions') LOOP
            INSERT INTO test_question (test_id, statement, choices, correct_choice, "order")
            VALUES (quiz_id, question_data->>'statement', question_data->'choices',
                    (question_data->>'correctChoice')::INTEGER, question_order);
            question_order := question_order + 1;
        END LOOP;
    END LOOP;
END;
$seed$;
