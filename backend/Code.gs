
/*
 * 구독노트 - Google Apps Script
 *
 * visitors: 기존 방문자 정보 저장
 * subscriptions: 구독 등록 / 조회 / 수정 / 삭제
 *
 * Google Sheets:
 * yonsei-major
 */

var SUB_NOTE_SHEET_URL = PropertiesService.getScriptProperties().getProperty('SUB_NOTE_SHEET_URL') || '';

var SUB_NOTE_VERSION = "subscription-v1"; // 기존 Frontend 핑 검증과 호환 유지

// 구독노트 메일은 인증된 발신 별칭으로만 발송합니다.
var SUB_NOTE_SENDER_ALIAS = PropertiesService.getScriptProperties().getProperty('SUB_NOTE_SENDER_ALIAS') || '';

var SUB_COLS = [
    "id",
    "name",
    "category",
    "amount",
    "cycle",
    "nextDate",
    "reminder",
    "memo",
    "source",
    "ownerKey"
];

var VISITOR_COLS = [
    "id",
    "landingUrl",
    "ip",
    "referer",
    "time_stamp",
    "utm",
    "device"
];


/*
 * HTTP GET 요청 처리
 */
function doGet(e) {

    var p = e && e.parameter ? e.parameter : {};
    var result;

    try {
        if (PropertiesService.getScriptProperties().getProperty("SUB_NOTE_PROXY_SECRET") && p.action !== "ping") throw new Error("POST proxy required");
        result = routeRequest_(p);
    } catch (error) {
        result = {
            success: false,
            error: String(
                error && error.message
                    ? error.message
                    : error
            )
        };
    }

    return apiResponse_(result, p.callback);
}


// Deploy this version before the v4 frontend. Optional server-only secret disables legacy GET data routes.
function doPost(e) {
    try {
        var raw = e && e.postData && e.postData.contents;
        if (typeof raw !== 'string' || raw.length > 12000) throw new Error('Invalid request body');
        var p = JSON.parse(raw);
        if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('Invalid request body');
        var secret = PropertiesService.getScriptProperties().getProperty('SUB_NOTE_PROXY_SECRET');
        if (secret && (typeof p.proxySecret !== 'string' || p.proxySecret !== secret)) throw new Error('Unauthorized proxy');
        delete p.proxySecret;
        delete p.callback;
        return apiResponse_(routeRequest_(p));
    } catch (error) {
        return apiResponse_({success:false,error:String(error.message || error)});
    }
}

/*
 * 요청 분기
 */
function routeRequest_(p) {

    // 서버 연결 상태 확인
    if (p.action === "ping") {
        return {
            success: true,
            version: SUB_NOTE_VERSION
        };
    }

    var db = SpreadsheetApp.openByUrl(
        SUB_NOTE_SHEET_URL
    );

    var table;

    /*
     * 기존 방문자 데이터 저장
     */
    if (p.table === "visitors") {

        if (p.action !== "insert") {
            throw new Error(
                "visitors: insert only"
            );
        }

        table = db.getSheetByName("visitors");

        if (!table) {
            throw new Error(
                "visitors sheet not found"
            );
        }

        var visit = parseData_(p.data);

        checkHeaders_(table, VISITOR_COLS);

        var newRow = VISITOR_COLS.map(
            function(key) {

                var value = String(
                    visit[key] === null ||
                    visit[key] === undefined
                        ? ""
                        : visit[key]
                ).slice(0, 1000);

                if (/^[=+@]/.test(value)) {
                    return "'" + value;
                }

                return value;
            }
        );

        table.appendRow(newRow);

        return {
            success: true
        };
    }

    /*
     * 구독 정보 관리
     */
    /*
     * 수업용 이메일/의견 폼: tab_final에만 기록하고 조회 API는 제공하지 않음.
     * 방문자 id는 ownerKey 원문이 아닌 SHA-256 파생값입니다.
     */
    if (p.table === "tab_final") {
        if (p.action !== "insert") {
            throw new Error("tab_final: insert only");
        }
        var feedbackSheet = db.getSheetByName("tab_final");
        if (!feedbackSheet) {
            throw new Error("tab_final sheet not found");
        }
        checkHeaders_(feedbackSheet, ["id", "email", "advice"]);
        var feedback = parseData_(p.data);
        var feedbackId = String(feedback.id || "").trim();
        var feedbackEmail = String(feedback.email || "").trim();
        var feedbackAdvice = String(feedback.advice || "").trim();
        if (!/^[a-f0-9]{32}$/.test(feedbackId)) {
            throw new Error("Invalid feedback id");
        }
        if (feedbackEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(feedbackEmail)) {
            throw new Error("Invalid email");
        }
        if (feedbackAdvice.length > 700) {
            throw new Error("Feedback too long");
        }
        // Sheets 수식으로 해석되는 문자열은 텍스트로 저장합니다.
        function safeFeedbackCell_(value) {
            return /^[=+@]/.test(value) ? "'" + value : value;
        }
        var feedbackLock = LockService.getScriptLock();
        feedbackLock.waitLock(20000);
        try {
            var lastFeedbackRow = feedbackSheet.getLastRow();
            var feedbackRow = 0;
            if (lastFeedbackRow > 1) {
                var knownIds = feedbackSheet.getRange(2, 1, lastFeedbackRow - 1, 1).getDisplayValues();
                for (var fi = 0; fi < knownIds.length; fi++) {
                    if (knownIds[fi][0] === feedbackId) {
                        feedbackRow = fi + 2;
                        break;
                    }
                }
            }
            var entry = [feedbackId, safeFeedbackCell_(feedbackEmail), safeFeedbackCell_(feedbackAdvice)];
            if (feedbackRow) {
                feedbackSheet.getRange(feedbackRow, 1, 1, 3).setValues([entry]);
            } else {
                feedbackSheet.appendRow(entry);
            }
            SpreadsheetApp.flush();
        } finally {
            feedbackLock.releaseLock();
        }
        // 감사 이메일은 처음 제출한 경우에만 1회 시도합니다.
        // 동일 브라우저에서 제출 내용을 수정해도 메일을 재발송하지 않습니다.
        // 메일 전송에 실패해도 이미 저장된 의견은 유지합니다.
        var feedbackMailSent = false;
        if (!feedbackRow) {
            feedbackMailSent = sendMail(feedbackEmail);
        }
        return {success: true, updated: !!feedbackRow, emailSent: feedbackMailSent};
    }

    // Discounts: public approved offers, private pending user reports.
    if (p.table === "discount_offers" || p.table === "discount_reports") {
        return snDiscountRoute_(p, db);
    }

    // Email verification and payment reminders are a separate server-managed feature.
    if (p.table === "reminder_settings") {
        return routeReminderSettings_(p, db);
    }

    if (p.table !== "subscriptions") {
        throw new Error("Invalid table");
    }

    table = db.getSheetByName(
        "subscriptions"
    );

    if (!table) {
        throw new Error(
            "subscriptions sheet not found"
        );
    }

    checkHeaders_(table, SUB_COLS);

    var ownerKey = String(
        p.ownerKey || ""
    );

    if (!/^[a-f0-9]{32}$/.test(ownerKey)) {
        throw new Error(
            "Invalid ownerKey"
        );
    }

    /*
     * Read
     */
    if (p.action === "read") {

        var rows = getAllSubscriptions_(table);

        var filtered = rows.filter(
            function(item) {
                return item.ownerKey === ownerKey;
            }
        );

        return {
            success: true,
            data: filtered.map(publicSubscription_)
        };
    }

    /*
     * Insert / Update / Delete
     */
    if (
        p.action !== "insert" &&
        p.action !== "update" &&
        p.action !== "delete"
    ) {
        throw new Error(
            "Unsupported action"
        );
    }

    var lock = LockService.getScriptLock();

    lock.waitLock(20000);

    try {

        var all = getAllSubscriptions_(table);

        /*
         * Insert
         */
        if (p.action === "insert") {

            var item = validatedSubscription_(
                parseData_(p.data),
                ownerKey
            );

            var existing = all.find(
                function(s) {
                    return s.id === item.id;
                }
            );

            if (existing) {

                if (existing.ownerKey !== ownerKey) {
                    throw new Error(
                        "ID already exists"
                    );
                }

                return {
                    success: true,
                    data: publicSubscription_(existing),
                    alreadyExists: true
                };
            }

            var newRow = SUB_COLS.map(
                function(key) {
                    return item[key];
                }
            );

            table.appendRow(newRow);

            SpreadsheetApp.flush();

            return {
                success: true,
                data: publicSubscription_(item)
            };
        }

        /*
         * 수정 또는 삭제할 구독 찾기
         */
        var targetId = String(
            p.id || ""
        );

        if (
            !/^sub-[A-Za-z0-9-]{8,90}$/.test(targetId)
        ) {
            throw new Error(
                "Invalid subscription ID"
            );
        }

        var target = all.find(
            function(s) {
                return (
                    s.id === targetId &&
                    s.ownerKey === ownerKey
                );
            }
        );

        if (!target) {
            throw new Error(
                "Subscription not found in this browser"
            );
        }

        /*
         * Delete
         */
        if (p.action === "delete") {

            table.deleteRow(target._row);

            SpreadsheetApp.flush();

            return {
                success: true,
                id: targetId
            };
        }

        /*
         * Update
         */
        var candidate = parseData_(p.data);

        candidate.id = targetId;

        var updated = validatedSubscription_(
            candidate,
            ownerKey
        );

        var updateRow = SUB_COLS.map(
            function(key) {
                return updated[key];
            }
        );

        table.getRange(
            target._row,
            1,
            1,
            SUB_COLS.length
        ).setValues([updateRow]);

        SpreadsheetApp.flush();

        return {
            success: true,
            data: publicSubscription_(updated)
        };

    } finally {

        lock.releaseLock();

    }
}


/*
 * JSON 문자열을 객체로 변환
 */
function parseData_(raw) {

    if (!raw || raw.length > 5000) {
        throw new Error(
            "Missing or oversized data"
        );
    }

    var data = JSON.parse(raw);

    if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        throw new Error(
            "Invalid JSON object"
        );
    }

    return data;
}


/*
 * Google Sheets 컬럼 확인
 */
function checkHeaders_(sheet, expected) {

    var actual = sheet.getRange(
        1,
        1,
        1,
        expected.length
    ).getDisplayValues()[0];

    expected.forEach(
        function(name, i) {

            if (actual[i] !== name) {
                throw new Error(
                    "Column mismatch at " +
                    (i + 1) +
                    ": expected " +
                    name
                );
            }

        }
    );
}


/*
 * 구독 데이터 검증
 */
function validatedSubscription_(data, ownerKey) {

    var id = String(data.id || "");
    var name = String(data.name || "").trim();
    var category = String(data.category || "");
    var amount = (typeof data.amount === "number" || (typeof data.amount === "string" && data.amount.trim() !== "")) ? Number(data.amount) : NaN;
    var cycle = String(data.cycle || "");
    var date = String(data.nextDate || "");
    var reminder = String(data.reminder || "");
    var memo = String(data.memo || "").trim();
    var source = String(data.source || "user");

    if (
        !/^sub-[A-Za-z0-9-]{8,90}$/.test(id)
    ) {
        throw new Error("Invalid ID");
    }

    if (!name || name.length > 60) {
        throw new Error(
            "Invalid service name"
        );
    }

    var categories = [
        "영상",
        "음악",
        "AI·생산성",
        "클라우드",
        "기타"
    ];

    if (
        categories.indexOf(category) === -1
    ) {
        throw new Error(
            "Invalid category"
        );
    }

    if (
        !isFinite(amount) ||
        Math.floor(amount) !== amount ||
        amount < 0 ||
        amount > 100000000
    ) {
        throw new Error(
            "Invalid amount"
        );
    }

    if (
        cycle !== "monthly" &&
        cycle !== "yearly"
    ) {
        throw new Error(
            "Invalid cycle"
        );
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        throw new Error(
            "Invalid nextDate"
        );
    }

    var segments = date.split("-").map(Number);

    var d = new Date(
        Date.UTC(
            segments[0],
            segments[1] - 1,
            segments[2]
        )
    );

    if (
        d.getUTCFullYear() !== segments[0] ||
        d.getUTCMonth() !== segments[1] - 1 ||
        d.getUTCDate() !== segments[2]
    ) {
        throw new Error(
            "Invalid calendar date"
        );
    }

    if (
        reminder !== "yes" &&
        reminder !== "no"
    ) {
        throw new Error(
            "Invalid reminder"
        );
    }

    if (memo.length > 300) {
        throw new Error(
            "Memo too long"
        );
    }

    if (
        /^\s*[=+@]/.test(name) ||
        /^\s*[=+@]/.test(memo)
    ) {
        throw new Error(
            "Spreadsheet formulas are not allowed"
        );
    }

    if (source !== "user") {
        source = "user";
    }

    return {
        id: id,
        name: name,
        category: category,
        amount: amount,
        cycle: cycle,
        nextDate: date,
        reminder: reminder,
        memo: memo,
        source: source,
        ownerKey: ownerKey
    };
}


/*
 * Google Sheets에서 구독 목록 읽기
 */
function getAllSubscriptions_(sheet) {

    if (sheet.getLastRow() < 2) {
        return [];
    }

    var values = sheet.getRange(
        2,
        1,
        sheet.getLastRow() - 1,
        SUB_COLS.length
    ).getValues();

    return values.map(
        function(row, index) {

            var item = {
                _row: index + 2
            };

            SUB_COLS.forEach(
                function(key, i) {

                    var value = row[i];

                    if (
                        key === "nextDate" &&
                        Object.prototype.toString.call(value) ===
                        "[object Date]"
                    ) {
                        value = Utilities.formatDate(
                            value,
                            "Asia/Seoul",
                            "yyyy-MM-dd"
                        );
                    }

                    item[key] = value;

                }
            );

            item.id = String(
                item.id || ""
            );

            item.ownerKey = String(
                item.ownerKey || ""
            );

            item.amount = Number(
                item.amount || 0
            );

            return item;
        }
    );
}


/*
 * Frontend에 전달할 구독 정보
 */
function publicSubscription_(s) {

    return {
        id: s.id,
        name: s.name,
        category: s.category,
        amount: s.amount,
        cycle: s.cycle,
        nextDate: s.nextDate,
        reminder: s.reminder,
        memo: s.memo,
        source: s.source
    };
}


/*
 * JSON / JSONP 응답 생성
 */
function apiResponse_(payload, callback) {

    var json = JSON.stringify(payload)
        .replace(/</g, "\\u003c")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");

    if (callback) {

        callback = String(callback);

        if (
            !/^[A-Za-z_$][A-Za-z0-9_$]{0,100}$/.test(callback)
        ) {
            return ContentService
                .createTextOutput(
                    JSON.stringify({
                        success: false,
                        error: "Invalid callback"
                    })
                )
                .setMimeType(
                    ContentService.MimeType.JSON
                );
        }

        return ContentService
            .createTextOutput(
                callback + "(" + json + ");"
            )
            .setMimeType(
                ContentService.MimeType.JAVASCRIPT
            );
    }

    return ContentService
        .createTextOutput(json)
        .setMimeType(
            ContentService.MimeType.JSON
        );
}

function verifyVisitorLink() {
  const ss = SpreadsheetApp.openByUrl(
    SUB_NOTE_SHEET_URL
  );

  const visitors = ss.getSheetByName("visitors");
  const subscriptions = ss.getSheetByName("subscriptions");

  // iPhone에서 등록한 넷플릭스의 ownerKey
  const ownerKey = String(
    subscriptions.getRange("J3").getValue()
  ).trim();

  // Frontend와 동일하게 SHA-256 해시 생성
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    ownerKey,
    Utilities.Charset.UTF_8
  );

  const expectedId = bytes
    .map(b => (b & 255).toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);

  // 새 배포 이후 방문 기록 확인
  const lastRow = visitors.getLastRow();
  const visitorIds = visitors
    .getRange(37, 1, lastRow - 36, 1)
    .getDisplayValues()
    .flat();

  const matches = visitorIds.filter(
    id => id.trim() === expectedId
  ).length;

  Logger.log("연결 성공 여부: " + (matches > 0));
  Logger.log("일치하는 방문 기록 수: " + matches);
}



/*
 * 의견 제출에 대한 감사 메일 - 교수님 제공 예제를 구독노트에 맞게 적용
 * MailApp 권한 승인이 필요할 수 있습니다.
 * 공개 인증 없는 웹 앱이므로 수업용 데모 이외에 사용하지 마세요.
 */
// 별칭이 설정되지 않았을 때 개인 메일 주소로 발송하지 않도록 차단합니다.
function snMailEscape_(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});
}
function snMailLayout_(title,content) {
    return '<!doctype html><html lang="ko"><body style="margin:0;background:#f1f4fa;font-family:Arial,sans-serif;color:#193153">'+
      '<table role="presentation" width="100%" cellspacing="0" cellpadding="20"><tr><td align="center">'+
      '<table role="presentation" width="100%" style="max-width:560px;background:#fff;border:1px solid #dce5f2;border-radius:12px" cellspacing="0" cellpadding="24">'+
      '<tr><td style="background:#18355f;color:white;font-size:22px;font-weight:bold">구독노트</td></tr>'+
      '<tr><td><h1 style="font-size:22px;margin:0 0 20px">'+snMailEscape_(title)+'</h1>'+content+
      '<p style="margin:24px 0"><a href="https://subscriptionnote.netlify.app/" style="background:#315de8;color:white;padding:12px 18px;text-decoration:none;border-radius:6px;display:inline-block">내 구독 관리하기</a></p>'+
      '<p style="font-size:12px;color:#61748d">구독노트 · 수업 프로젝트<br>직접 신청하지 않았다면 이 메일을 무시해 주세요.</p></td></tr></table></td></tr></table></body></html>';
}
function snReminderHtml_(name,due,amount) {
    return snMailLayout_('결제일까지 2일 남았습니다.', '<div style="background:#edf2fa;padding:18px;border-radius:8px">'+
      '<strong>'+snMailEscape_(name)+'</strong><p>결제 예정일: '+snMailEscape_(due)+'</p><p style="font-size:24px;font-weight:bold">'+snMailEscape_(amount)+'원</p></div>'+
      '<p>알림 수신을 원하지 않으면 구독 수정 화면에서 해제할 수 있습니다.</p>');
}

function sendSubscriptionEmail_(mail) {
    var aliases = GmailApp.getAliases().map(function(alias) {
        return String(alias).trim().toLowerCase();
    });
    if (aliases.indexOf(SUB_NOTE_SENDER_ALIAS.toLowerCase()) === -1) {
        throw new Error('구독노트 발신 별칭이 확인되지 않습니다. 개인 주소로 대체 발송하지 않았습니다.');
    }
    var options = {
        from: SUB_NOTE_SENDER_ALIAS,
        replyTo: SUB_NOTE_SENDER_ALIAS,
        name: '구독노트'
    };
    if (mail.htmlBody) options.htmlBody = mail.htmlBody;
    GmailApp.sendEmail(mail.to, mail.subject, mail.body, options);
}

function sendMail(email) {
    // 공개 JSONP 의견 폼에 대한 자동 발송 남용을 줄이기 위해 일일 상한을 둡니다.
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
        var addr = String(email || '').trim();
        if (addr.length > 254 || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(addr)) return false;
        var day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
        var key = 'feedback_thanks_mail_count_' + day;
        var props = PropertiesService.getScriptProperties();
        var count = Number(props.getProperty(key) || 0);
        if (count >= 20 || MailApp.getRemainingDailyQuota() < 1) {
            Logger.log('Feedback mail safety cap or Gmail quota reached');
            return false;
        }
        // Increment before sending: a retry should not cause duplicate unsolicited mail.
        props.setProperty(key, String(count + 1));
        sendSubscriptionEmail_({
            to: addr,
            subject: '[구독노트] 의견을 보내주셔서 감사합니다.',
            body: '구독노트에 의견을 보내주셔서 감사합니다.\n보내주신 의견은 수업 프로젝트 개선에 참고하겠습니다.\n현재 정식 출시 및 출시 알림 발송 일정은 확정되지 않았습니다.\n구독노트 팀 드림',
            htmlBody: '<html><body><p>구독노트에 의견을 보내주셔서 감사합니다.</p>' +
              '<p>보내주신 의견은 수업 프로젝트 개선에 참고하겠습니다.</p>' +
              '<p>현재 정식 출시 및 출시 알림 발송 일정은 확정되지 않았습니다.</p>' +
              '<p>구독노트 팀 드림</p></body></html>'
        });
        return true;
    } catch (error) {
        Logger.log('Thank-you email could not be sent: ' + String(error));
        return false;
    } finally {
        lock.releaseLock();
    }
}

/*
 * 첫 사용 시 메일 전송 권한 승인용 수동 실행 함수.
 * 이메일을 보내지는 않고 사용 가능한 발송 한도만 조회합니다.
 */
function authorizeMailAccess() {
    Logger.log('오늘 남은 메일 발송 수: ' + MailApp.getRemainingDailyQuota());
    var aliases = GmailApp.getAliases().map(function(alias) {
        return String(alias).trim().toLowerCase();
    });
    if (aliases.indexOf(SUB_NOTE_SENDER_ALIAS.toLowerCase()) === -1) {
        throw new Error('발신 별칭 인증이 필요합니다: ' + SUB_NOTE_SENDER_ALIAS);
    }
    Logger.log('구독노트 발신 별칭 사용 가능: ' + SUB_NOTE_SENDER_ALIAS);
}

// 실제 메일의 발신 주소를 확인하는 수동 테스트 (Apps Script 편집기에서 1회 실행)
function testAliasSender() {
    var recipient = Session.getEffectiveUser().getEmail();
    if (!recipient) throw new Error('실행 계정의 이메일 주소를 확인할 수 없습니다.');
    sendSubscriptionEmail_({
        to: recipient,
        subject: '[구독노트] 발신 주소 확인 테스트',
        body: '구독노트 메일 발신 별칭 테스트입니다. 발신자 및 답장 주소를 확인해 주세요.'
    });
    Logger.log('발신 별칭 테스트 메일 전송 완료 (본인 계정).');
}


/* ======================================================================
   실제 결제일 2일 전 알림 (Asia/Seoul) — 수업 프로젝트 버전
   1) 사용자가 이메일 인증코드 수신 후 10분 안에 인증하면 저장됩니다.
   2) 시트 reminder_settings: ownerKey | email | enabled | updatedAt
   3) 시트 reminder_log: messageKey | subscriptionId | dueDate | sentAt | status
   4) Apps Script editor에서 installDailyReminderTrigger() 1회 실행 필수.
   5) public doGet에는 메일 발송 자체를 허용하지 않습니다.
   주의: GET/JSONP, browser ownerKey는 실제 사용자 로그인 인증이 아닙니다.
   웹 공개 서비스에 쓰기 전에 HTTPS POST, 계정 인증, 개인정보 처리 방침 필요.
   ====================================================================== */
var REMINDER_SETTINGS_COLS = ['ownerKey','email','enabled','updatedAt'];
var REMINDER_LOG_COLS = ['messageKey','subscriptionId','dueDate','sentAt','status'];
var REMINDER_TZ = 'Asia/Seoul';
var REMINDER_VERIFY_TTL = 600; // seconds
var REMINDER_MAIL_CAP = 30; // verification requests/day across entire demo

function reminderEmailValid_(email) {
    return email.length <= 254 && /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email);
}

function reminderHash_(value) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8);
    return bytes.map(function(b) {return ('0' + (b&255).toString(16)).slice(-2);}).join('');
}

function reminderSettingsRow_(sheet, ownerKey) {
    if (sheet.getLastRow() < 2) return null;
    var rows=sheet.getRange(2,1,sheet.getLastRow()-1,REMINDER_SETTINGS_COLS.length).getValues();
    for (var i=0;i<rows.length;i++) {
        if (String(rows[i][0]) === ownerKey) {
            return {_row:i+2,ownerKey:String(rows[i][0]),email:String(rows[i][1]),enabled:String(rows[i][2])};
        }
    }
    return null;
}

function reminderMaskedEmail_(email) {
    if (!email || email.indexOf('@') === -1) return '';
    var bits=email.split('@');
    return bits[0].slice(0,2) + '***@' + bits.slice(1).join('@');
}

function routeReminderSettings_(p, db) {
    var sheet = db.getSheetByName('reminder_settings');
    if (!sheet) throw new Error('reminder_settings 시트가 없습니다.');
    checkHeaders_(sheet,REMINDER_SETTINGS_COLS);
    var ownerKey=String(p.ownerKey || '');
    if (!/^[a-f0-9]{32}$/.test(ownerKey)) throw new Error('유효하지 않은 브라우저 식별값입니다.');
    var current;
    if (p.action === 'readReminderSettings') {
        current=reminderSettingsRow_(sheet,ownerKey);
        return {success:true,configured:!!current,enabled:!!current&&current.enabled==='yes',
            maskedEmail:current?reminderMaskedEmail_(current.email):''};
    }
    if (p.action === 'readReminderHistory') {
        var subSheet=db.getSheetByName('subscriptions'), logSheet=db.getSheetByName('reminder_log');
        if(!subSheet||!logSheet) throw new Error('알림 이력 시트가 없습니다.');
        checkHeaders_(subSheet,SUB_COLS);checkHeaders_(logSheet,REMINDER_LOG_COLS);
        var mine=Object.create(null);
        getAllSubscriptions_(subSheet).forEach(function(s){if(s.ownerKey===ownerKey)mine[s.id]=s.name;});
        var entries=logSheet.getLastRow()>1?logSheet.getRange(2,1,logSheet.getLastRow()-1,5).getValues():[];
        entries=entries.map(function(r){return [String(r[0]),String(r[1]),snDiscountDate_(r[2]),Object.prototype.toString.call(r[3])==='[object Date]'?Utilities.formatDate(r[3],REMINDER_TZ,'yyyy-MM-dd HH:mm:ss'):String(r[3]),String(r[4])];});
        return {success:true,data:entries.filter(function(r){return Object.prototype.hasOwnProperty.call(mine,r[1]) && r[0]===reminderMessageKey_({id:r[1],ownerKey:ownerKey},r[2]);}).slice(-20).reverse().map(function(r){return {name:mine[r[1]],dueDate:r[2],sentAt:r[3],status:r[4]};})};
    }
    if (p.action === 'disableReminder') {
        var lock=LockService.getScriptLock();
        lock.waitLock(20000);
        try {
            current=reminderSettingsRow_(sheet,ownerKey);
            if (current) {
                // Stop further sends and erase the stored address on opt-out.
                sheet.getRange(current._row,1,1,4).setValues([[ownerKey,'','no',
                    Utilities.formatDate(new Date(),REMINDER_TZ,'yyyy-MM-dd HH:mm:ss')]]);
            }
            CacheService.getScriptCache().remove('snreminder_'+ownerKey);
            SpreadsheetApp.flush();
            return {success:true,enabled:false};
        } finally {lock.releaseLock();}
    }
    if (p.action === 'sendReminderCode') {
        var email=String(p.email||'').trim().toLowerCase();
        if (!reminderEmailValid_(email)) throw new Error('이메일 주소 형식을 확인해 주세요.');
        if (String(p.consent||'') !== 'yes') throw new Error('알림 수신 동의가 필요합니다.');
        var cache=CacheService.getScriptCache();
        var key='snreminder_'+ownerKey;
        var emailKey='snremindermail_'+reminderHash_(email).slice(0,32);
        var lock=LockService.getScriptLock();
        lock.waitLock(20000);
        try {
            // Per-browser/email cooldown and global daily cap reduce unwanted mail.
            if (cache.get('cool_'+ownerKey) || cache.get(emailKey)) {
                throw new Error('인증 메일을 이미 발송했습니다. 잠시 후 다시 시도해 주세요.');
            }
            var today=Utilities.formatDate(new Date(),REMINDER_TZ,'yyyyMMdd');
            var dailyKey='reminder_verification_mails_'+today;
            var prop=PropertiesService.getScriptProperties();
            var count=Number(prop.getProperty(dailyKey)||0);
            if (count>=REMINDER_MAIL_CAP) throw new Error('오늘 인증 메일 한도에 도달했습니다. 다음 날 다시 시도해 주세요.');
            if (MailApp.getRemainingDailyQuota()<1) throw new Error('Google 계정 메일 발송 한도에 도달했습니다.');
            var code=String(Math.floor(100000 + Math.random()*900000));
            var codeHash=reminderHash_(ownerKey+'|'+email+'|'+code);
            // Mail may fail. Only cache challenge after successful mail send.
            sendSubscriptionEmail_({to:email,
                subject:'[구독노트] 결제 알림 이메일 인증번호',
                body:'구독노트 결제일 2일 전 알림을 신청하셨습니다.\n인증번호: '+code+
                    '\n유효시간: 10분\n직접 신청한 것이 아니라면 이 이메일을 무시해 주세요.',
                htmlBody:snMailLayout_('이메일 인증번호', '<p>아래 6자리 번호를 10분 안에 입력해 주세요.</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px">'+snMailEscape_(code)+'</p>'),
                name:'구독노트'});
            cache.put(key,JSON.stringify({email:email,codeHash:codeHash,attempts:0,expiresAt:Date.now()+REMINDER_VERIFY_TTL*1000}),REMINDER_VERIFY_TTL);
            cache.put('cool_'+ownerKey,'1',60);
            cache.put(emailKey,'1',60);
            prop.setProperty(dailyKey,String(count+1));
            return {success:true,message:'인증번호를 발송했습니다. 10분 안에 입력해 주세요.'};
        } finally {lock.releaseLock();}
    }
    if (p.action === 'verifyReminderCode') {
        var code=String(p.code||'').trim();
        if (!/^\d{6}$/.test(code)) throw new Error('6자리 인증번호를 입력해 주세요.');
        var lock=LockService.getScriptLock();
        lock.waitLock(20000);
        try {
            var cache=CacheService.getScriptCache(),key='snreminder_'+ownerKey;
            var raw=cache.get(key);
            if (!raw) throw new Error('인증번호가 만료됐습니다. 인증 메일을 다시 요청해 주세요.');
            var challenge=JSON.parse(raw);
            if (!challenge.expiresAt || Date.now()>challenge.expiresAt) {
                cache.remove(key);
                throw new Error('인증번호 유효시간 10분이 지났습니다. 새로 요청해 주세요.');
            }
            if (challenge.attempts>=5) {cache.remove(key);throw new Error('인증 시도 횟수를 초과했습니다.');}
            if (reminderHash_(ownerKey+'|'+challenge.email+'|'+code)!==challenge.codeHash) {
                challenge.attempts++;
                if (challenge.attempts>=5) cache.remove(key);
                else cache.put(key,JSON.stringify(challenge),Math.max(1,Math.ceil((challenge.expiresAt-Date.now())/1000)));
                throw new Error('인증번호가 일치하지 않습니다.');
            }
            current=reminderSettingsRow_(sheet,ownerKey);
            var row=[ownerKey,challenge.email,'yes',
                Utilities.formatDate(new Date(),REMINDER_TZ,'yyyy-MM-dd HH:mm:ss')];
            if (current) sheet.getRange(current._row,1,1,4).setValues([row]);
            else sheet.appendRow(row);
            SpreadsheetApp.flush();
            cache.remove(key);
            return {success:true,configured:true,enabled:true,maskedEmail:reminderMaskedEmail_(challenge.email)};
        } finally {lock.releaseLock();}
    }
    throw new Error('지원하지 않는 알림 요청입니다.');
}

// Base billing date stays anchored to the original day-of-month (31st etc.).
function scheduledDateForIndex_(baseParts,cycle,n) {
    var year=baseParts[0],month=baseParts[1],day=baseParts[2];
    if (cycle==='yearly') year+=n;
    else {var serial=year*12+month-1+n;year=Math.floor(serial/12);month=serial%12+1;}
    var maxDay=new Date(Date.UTC(year,month,0)).getUTCDate();
    return [year,month,Math.min(day,maxDay)].map(function(v,i){return i===0?String(v):('0'+v).slice(-2);}).join('-');
}

function validReminderDate_(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    var t=Date.parse(iso+'T00:00:00Z');
    return isFinite(t) && new Date(t).toISOString().slice(0,10)===iso;
}

function nextOccurrenceOnOrAfter_(baseIso,cycle,targetIso) {
    if (!validReminderDate_(baseIso) || !validReminderDate_(targetIso) ||
        (cycle!=='monthly' && cycle!=='yearly')) return null;
    var b=baseIso.split('-').map(Number), t=targetIso.split('-').map(Number);
    var n=cycle==='yearly'?t[0]-b[0]:(t[0]-b[0])*12+t[1]-b[1];
    n=Math.max(0,n);
    // 31 Jan -> 28 Feb or 31 Mar; Feb 29 -> Feb 28 in non-leap years.
    for(var i=0;i<4;i++,n++){
        var candidate=scheduledDateForIndex_(b,cycle,n);
        if(candidate>=targetIso)return candidate;
    }
    return null;
}

function reminderMessageKey_(item,dueDate) {
    return reminderHash_('v4|'+String(item.ownerKey)+'|'+String(item.id)+'|'+String(dueDate));
}
function legacyReminderMessageKey_(item,dueDate) {
    // Keep existing delivery reservations valid during migration.
    return reminderHash_(String(item.id)+'|'+String(dueDate));
}

// NEVER expose these functions through doGet. Editor/clock trigger only.
function runDailyReminderChecks() { return processDailyReminders_(false); }

// Safe demonstration: same real data and eligibility logic, no writes or emails.
// Logs only counts, not names, addresses, or owner keys.
function previewDailyReminderChecks() { return processDailyReminders_(true); }

function processDailyReminders_(dryRun) {
    var db=SpreadsheetApp.openByUrl(SUB_NOTE_SHEET_URL);
    var subs=db.getSheetByName('subscriptions');
    var settingsSheet=db.getSheetByName('reminder_settings');
    var log=db.getSheetByName('reminder_log');
    if (!subs || !settingsSheet || !log) throw new Error('필요한 구독/알림 시트가 없습니다.');
    checkHeaders_(subs,SUB_COLS);
    checkHeaders_(settingsSheet,REMINDER_SETTINGS_COLS);
    checkHeaders_(log,REMINDER_LOG_COLS);
    var lock=LockService.getScriptLock();
    lock.waitLock(20000);
    try {
        var today=Utilities.formatDate(new Date(),REMINDER_TZ,'yyyy-MM-dd');
        var parts=today.split('-').map(Number);
        var dueDay=Utilities.formatDate(new Date(Date.UTC(parts[0],parts[1]-1,parts[2]+2)),'UTC','yyyy-MM-dd');
        var owners={};
        if(settingsSheet.getLastRow()>=2) {
            settingsSheet.getRange(2,1,settingsSheet.getLastRow()-1,4).getValues().forEach(function(row){
                var email=String(row[1]||'').trim().toLowerCase();
                if(String(row[2])==='yes' && reminderEmailValid_(email)) owners[String(row[0])]=email;
            });
        }
        var sent={};
        if(log.getLastRow()>=2) {
            log.getRange(2,1,log.getLastRow()-1,1).getValues().forEach(function(row){
                // Reserve already attempted keys (including errors) to avoid duplicate sends.
                sent[String(row[0])]=true;
            });
        }
        var result={date:today,dueDate:dueDay,dryRun:dryRun,checked:0,eligible:0,sent:0,skipped:0,failed:0,quotaBlocked:0,capBlocked:0};
        var attempted=0;
        var rows=getAllSubscriptions_(subs);
        rows.forEach(function(s){
            result.checked++;
            if(!/^sub-[A-Za-z0-9-]{8,90}$/.test(s.id) || s.reminder!=='yes' || !owners[s.ownerKey]) {result.skipped++;return;}
            var due=nextOccurrenceOnOrAfter_(String(s.nextDate),s.cycle,dueDay);
            if(due!==dueDay){result.skipped++;return;}
            var key=reminderMessageKey_(s,due);
            if(sent[key]||sent[legacyReminderMessageKey_(s,due)]){result.skipped++;return;}
            result.eligible++;
            if(dryRun){sent[key]=true;return;}
            if(attempted>=25){result.skipped++;result.capBlocked++;return;}
            if(MailApp.getRemainingDailyQuota()<1){result.failed++;result.quotaBlocked++;return;}
            attempted++;
            var amount=Number(s.amount);
            var amountText=isFinite(amount)?amount.toLocaleString('ko-KR'):'0';
            var name=String(s.name).replace(/[\r\n]/g,' ').slice(0,60);
            // Log 'pending' BEFORE sending: safer against reentrant/timeout duplicate emails.
            var logRow=log.getLastRow()+1;
            var now=Utilities.formatDate(new Date(),REMINDER_TZ,'yyyy-MM-dd HH:mm:ss');
            log.appendRow([key,s.id,due,now,'pending']);
            sent[key]=true;
            SpreadsheetApp.flush();
            try {
                sendSubscriptionEmail_({
                    to:owners[s.ownerKey],
                    subject:'[구독노트] '+name+' 결제일 2일 전 안내',
                    body:'안녕하세요. 구독노트입니다.\n\n'+name+' 구독의 결제일이 2일 남았습니다.\n'+
                        '결제 예정일: '+due+'\n예정 금액: '+amountText+'원\n\n'+
                        '알림을 원하지 않으면 구독노트의 [구독 등록/수정] 화면에서 해제할 수 있습니다.\n'+
                        '이 메일은 사용자가 직접 인증하고 신청한 결제 알림입니다.',
                    htmlBody:snReminderHtml_(name,due,amountText),
                    name:'구독노트'
                });
                log.getRange(logRow,5).setValue('sent');
                result.sent++;
            } catch(e) {
                log.getRange(logRow,5).setValue('failed');
                result.failed++;
                Logger.log('메일 발송 실패: '+String(s.id)+' '+String(e));
            }
        });
        if(!dryRun) SpreadsheetApp.flush();
        Logger.log(JSON.stringify(result));
        return result;
    } finally {lock.releaseLock();}
}

// 1회만 실행하면 매일 오전 9~10시 사이(서울 시간)에 발송할 트리거가 설치됩니다.
function installDailyReminderTrigger() {
    var existing=ScriptApp.getProjectTriggers().filter(function(t){
        return t.getHandlerFunction()==='runDailyReminderChecks';
    });
    if(existing.length){Logger.log('이미 자동 알림 트리거가 설치되어 있습니다.');return;}
    ScriptApp.newTrigger('runDailyReminderChecks').timeBased().inTimezone(REMINDER_TZ).atHour(9).everyDays(1).create();
    Logger.log('Asia/Seoul 오전 9~10시 사이 매일 실행 트리거 설치 완료');
}

function removeDailyReminderTrigger() {
    ScriptApp.getProjectTriggers().forEach(function(t){
        if(t.getHandlerFunction()==='runDailyReminderChecks')ScriptApp.deleteTrigger(t);
    });
    Logger.log('일일 알림 트리거 제거 완료');
}


/* =======================================================================
   구독노트 할인 정보 기능 (데모데이 구현)
   - discount_offers: approved + verifiedAt + HTTPS 출처만 실혜택으로 공개
   - discount_offers: demo는 실제 혜택이 아닌 가상 시연 정보임을 표시
   - discount_reports: 공개 insert 전용, 초기 상태 pending, 제보 목록 공개 불가
   - 누구나 실행할 수 있는 승인 API는 만들지 않습니다.
   ======================================================================= */
var SN_DISCOUNT_OFFERS_COLS = [
    'id','serviceName','title','benefit','conditions',
    'sourceUrl','validUntil','verifiedAt','status'
];
var SN_DISCOUNT_REPORTS_COLS = [
    'id','serviceName','title','benefit','conditions',
    'sourceUrl','reporterHash','submittedAt','status'
];

function snDiscountCell_(value) {
    var s = String(value === null || value === undefined ? '' : value);
    // Prevent untrusted entries from being evaluated as formulas in Sheets.
    return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function snDiscountText_(value, maxLen, required, label) {
    var s = String(value === null || value === undefined ? '' : value).trim();
    if (required && !s) throw new Error(label + '을(를) 입력해 주세요.');
    if (s.length > maxLen) throw new Error(label + '이(가) 너무 깁니다.');
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)) throw new Error(label + ' 형식이 올바르지 않습니다.');
    return s;
}
function snDiscountHttps_(value) {
    var url = String(value || '').trim();
    return /^https:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/i.test(url) && url.length <= 450;
}
function snDiscountDate_(value) {
    if (Object.prototype.toString.call(value) === '[object Date]') {
        return Utilities.formatDate(value, 'Asia/Seoul', 'yyyy-MM-dd');
    }
    return String(value || '').trim().slice(0, 10);
}
function snDiscountHash_(value) {
    var bytes = Utilities.computeDigest(
        Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8
    );
    return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 32);
}
function snDiscountRoute_(p, db) {
    if (p.table === 'discount_offers') {
        if (p.action !== 'read') throw new Error('할인 정보는 조회만 가능합니다.');
        var offersSheet = db.getSheetByName('discount_offers');
        if (!offersSheet) throw new Error('할인 정보 시트가 없습니다. snSetupDiscountDemoSheets 함수를 먼저 실행하세요.');
        checkHeaders_(offersSheet, SN_DISCOUNT_OFFERS_COLS);
        var count = offersSheet.getLastRow() - 1;
        var rows = count > 0 ? offersSheet.getRange(2, 1, count, 9).getValues() : [];
        var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
        var data = [];
        rows.forEach(function (r) {
            var status = String(r[8] || '').trim().toLowerCase();
            if (status !== 'approved' && status !== 'demo') return;
            var url = String(r[5] || '').trim();
            var until = snDiscountDate_(r[6]);
            var verified = snDiscountDate_(r[7]);
            var demo = status === 'demo';
            if (!demo && (!snDiscountHttps_(url) || !/^\d{4}-\d{2}-\d{2}$/.test(verified))) return;
            if (!demo && until && until < today) return;
            // Backend guard: even a valid official-source URL is insufficient
            // if the verification date is older than 30 days.
            if (!demo) {
                var verifiedMs = Date.parse(verified + 'T00:00:00Z');
                var todayMs = Date.parse(today + 'T00:00:00Z');
                if (!isFinite(verifiedMs) || verifiedMs > todayMs ||
                    (todayMs - verifiedMs) > 30 * 86400000) return;
            }
            var title = String(r[2] || '').trim();
            var serviceName = String(r[1] || '').trim();
            if (!title || !serviceName) return;
            data.push({
                id: String(r[0] || ''), serviceName: serviceName.slice(0, 80),
                title: title.slice(0, 100), benefit: String(r[3] || '').slice(0, 200),
                conditions: String(r[4] || '').slice(0, 500),
                sourceUrl: demo ? '' : url, validUntil: until,
                verifiedAt: demo ? '' : verified, isDemo: demo,
                status: demo ? 'demo' : 'approved'
            });
        });
        return {success: true, data: data, demoCount: data.filter(function (x) {return x.isDemo;}).length};
    }

    if (p.table !== 'discount_reports' || p.action !== 'insert') {
        throw new Error('할인 제보는 제출만 가능합니다.');
    }
    var sheet = db.getSheetByName('discount_reports');
    if (!sheet) throw new Error('제보 시트가 없습니다. snSetupDiscountDemoSheets 함수를 먼저 실행하세요.');
    checkHeaders_(sheet, SN_DISCOUNT_REPORTS_COLS);
    var key = String(p.ownerKey || '').trim();
    if (!/^[a-f0-9]{32}$/.test(key)) throw new Error('브라우저 식별 정보를 확인해 주세요.');
    var d = parseData_(p.data);
    var service = snDiscountText_(d.serviceName, 80, true, '구독 서비스');
    var title = snDiscountText_(d.title, 100, true, '혜택 제목');
    var benefit = snDiscountText_(d.benefit, 200, true, '할인 내용');
    var conditions = snDiscountText_(d.conditions, 500, false, '적용 조건');
    var url = snDiscountText_(d.sourceUrl, 450, true, '출처 링크');
    if (!snDiscountHttps_(url)) throw new Error('공식 안내 페이지 등 HTTPS 출처 링크를 입력해 주세요.');
    var reporter = snDiscountHash_(key);
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
        // Abuse limit. For a public class demo, this is not a substitute for authentication.
        var day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
        var props = PropertiesService.getScriptProperties();
        var rateKey = 'sn_discount_reports_' + day;
        var ownerRateKey = 'sn_discount_reports_owner_' + day + '_' + reporter;
        var countToday = Number(props.getProperty(rateKey) || '0');
        var ownerToday = Number(props.getProperty(ownerRateKey) || '0');
        if (countToday >= 100) throw new Error('오늘의 제보 접수 한도에 도달했습니다.');
        if (ownerToday >= 5) throw new Error('한 브라우저에서 하루에 최대 5건까지 제보할 수 있습니다.');
        var end = sheet.getLastRow();
        var start = Math.max(2, end - 80);
        if (end >= start) {
            var recent = sheet.getRange(start, 1, end - start + 1, 9).getDisplayValues();
            for (var i = 0; i < recent.length; i++) {
                if (recent[i][6] === reporter && recent[i][5] === url && recent[i][2] === title) {
                    return {success:true, alreadyExists:true, status:'pending'};
                }
            }
        }
        var reportId = 'rep-' + Utilities.getUuid();
        var stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
        sheet.appendRow([
            reportId, snDiscountCell_(service), snDiscountCell_(title),
            snDiscountCell_(benefit), snDiscountCell_(conditions),
            snDiscountCell_(url), reporter, stamp, 'pending'
        ]);
        props.setProperty(rateKey, String(countToday + 1));
        props.setProperty(ownerRateKey, String(ownerToday + 1));
        return {success:true, status:'pending', reportId:reportId};
    } finally {
        lock.releaseLock();
    }
}

/**
 * Apps Script 편집기에서 단 한 번 수동 실행합니다.
 * 운영 중인 기존 시트, 데이터와 이메일 설정은 변경하지 않습니다.
 */
function snSetupDiscountDemoSheets() {
    var db = SpreadsheetApp.openByUrl(SUB_NOTE_SHEET_URL);
    function ensure(name, cols) {
        var sheet = db.getSheetByName(name);
        if (!sheet) sheet = db.insertSheet(name);
        if (sheet.getLastRow() === 0) {
            sheet.getRange(1,1,1,cols.length).setValues([cols]);
            sheet.setFrozenRows(1);
            sheet.getRange(1,1,1,cols.length).setFontWeight('bold').setBackground('#e9eef9');
        }
        checkHeaders_(sheet, cols);
        return sheet;
    }
    var offers = ensure('discount_offers', SN_DISCOUNT_OFFERS_COLS);
    ensure('discount_reports', SN_DISCOUNT_REPORTS_COLS);
    if (offers.getLastRow() === 1) {
        // Demonstration examples ONLY. These are not confirmed commercial offers.
        var samples = [
            ['demo-melon','멜론','음악 구독 결제수단 할인 예시','월 2,000원 할인 (가상)','특정 결제수단 사용 시 할인된다고 가정한 시연 데이터','','','','demo'],
            ['demo-youtube','유튜브 프리미엄','영상 구독 요금제 변경 예시','월 1,500원 절약 (가상)','요금제를 변경할 때 차액이 발생한다고 가정한 시연 데이터','','','','demo'],
            ['demo-chatgpt','ChatGPT','생산성 구독 프로모션 예시','월 10% 할인 (가상)','한시적으로 프로모션이 진행된다고 가정한 시연 데이터','','','','demo']
        ];
        offers.getRange(2,1,samples.length,9).setValues(samples);
    }
    Logger.log('할인 기능용 시트를 준비했습니다. 가상 예시 데이터는 실제 혜택이 아닙니다.');
}
