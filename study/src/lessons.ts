import type { Lesson, SourceKey, Step, StepKind } from './model.ts';

const all: Step[] = [];
function n(id: string, title: string, file: SourceKey, match: string, kind: StepKind, depth: number,
  from: string, to: string, detail: string, input: string, output: string, next: string, design = 'layers') {
  const value: Step = { id, title, ref: { file, match }, kind, depth, from, to, detail, input, output, next, design };
  all.push(value);
  return id;
}

// These are reviewed learning paths, not a runtime trace or automatic Java call-graph analysis.
n('form', '버튼에서 submit 함수로', 'page', 'onSubmit={submit}', 'call', 0, '폼', 'AuthPage',
  'type="submit" 버튼이나 Enter로 폼을 제출하면 onSubmit에 연결한 submit 함수가 실행됩니다. 연결할 때 submit()으로 즉시 실행하는 것이 아닙니다.',
  '폼 제출 이벤트 event', 'submit(event) 실행', 'event.preventDefault()로 기본 제출을 막습니다.', 'async');
n('input', '폼의 입력값을 꺼냅니다', 'page', 'const data = new FormData(event.currentTarget);', 'call', 1, 'submit', 'FormData',
  'event.currentTarget은 이 이벤트가 연결된 실제 form입니다. 입력 요소의 name을 기준으로 값을 읽고 이름·이메일의 앞뒤 공백을 제거합니다.',
  'name · email · password · passwordConfirm', '입력값 변수들', 'invalid 객체에 입력 오류를 모읍니다.', 'validation');
n('client-check', '서버에 보내기 전에 검사', 'page', 'const invalid: Record<string, string> = {};', 'condition', 1, 'submit', '입력 검사',
  '가입 모드일 때 이름과 확인 비밀번호를 검사하고, 이메일 형식과 비밀번호 길이를 확인합니다. 오류가 있으면 이 함수 안에서 끝납니다.',
  '사용자가 입력한 문자열', '오류가 없으면 빈 객체 {}', '오류가 없을 때만 setBusy(true)로 진행합니다.', 'validation');
n('invalid', '입력 오류이면 여기서 종료', 'page', 'if (Object.keys(invalid).length)', 'error', 1, '입력 검사', '화면',
  'errors를 저장하고 첫 오류 입력칸에 커서를 옮긴 뒤 return합니다. 아직 try에 들어가기 전이므로 API 요청도 finally도 실행하지 않습니다.',
  '예: passwordConfirm 불일치', '입력칸 아래 오류 메시지', '사용자가 입력을 고치고 다시 제출할 수 있습니다.', 'validation');
n('busy', '기다리는 동안 중복 제출 방지', 'page', 'setBusy(true);', 'state', 0, 'AuthPage', '버튼',
  'busy=true이면 로그인·가입 버튼이 비활성화됩니다. 성공 여부를 저장하는 값이 아니라 요청을 처리하고 있다는 표시입니다.',
  '입력 검사 통과', 'busy = true', 'try에서 authApi를 호출하고 await합니다.', 'async');
n('csrf-call', '변경 요청 전에 CSRF 토큰 요청', 'api', "const csrf = await request<{ token: string; headerName: string }>('csrf');", 'call', 1, 'API', 'Controller',
  'post는 먼저 GET /api/auth/csrf를 요청합니다. 인증 때 토큰이 교체되므로 이전 토큰을 계속 재사용하지 않습니다.',
  'GET /api/auth/csrf · 같은 출처 쿠키', '서버 응답을 기다리는 Promise', '서버의 csrf()가 토큰과 헤더 이름을 응답합니다.', 'security');
n('csrf-return', '토큰이 post의 csrf 변수로 돌아옴', 'controller', '@GetMapping("/csrf")', 'return', 0, 'Controller', 'API',
  'Controller는 Spring이 전달한 CsrfToken에서 token과 headerName을 꺼냅니다. request가 읽은 JSON이 post 함수의 csrf 변수에 들어갑니다.',
  'CsrfToken', '{ token, headerName }', 'POST 헤더에 [csrf.headerName]: csrf.token을 넣습니다.', 'security');
n('post', '입력값을 JSON으로 서버에 전송', 'api', "return request<T>(path, { method: 'POST'", 'call', 1, 'API', '서버 필터',
  'post는 입력을 JSON으로 바꾸고 Content-Type과 CSRF 헤더를 붙여 request를 호출합니다. signup이면 /api/auth/signup, login이면 /api/auth/login입니다.',
  '입력 객체 + CSRF 토큰', 'POST HTTP 요청', 'Controller 전에 요청 필터들이 검사합니다.', 'contract');
n('origin', '요청 출처와 시도 횟수 검사', 'filter', 'if (!origins.contains(req.getHeader("Origin")))', 'condition', 2, '요청', '요청 필터',
  'RequestProtectionFilter는 변경 요청의 Origin을 확인하고 가입·로그인 횟수를 제한합니다. 출처가 다르면 403, 횟수를 넘으면 429로 즉시 응답하고 중단합니다.',
  'Origin · 경로 · 요청 IP', '정상이면 chain.doFilter로 계속', 'CSRF와 경로별 접근 조건도 통과해야 합니다.', 'security');
n('security-pass', '인증 없이 허용되어도 CSRF는 검사', 'security', '.requestMatchers("/api/auth/csrf"', 'condition', 2, '보안 필터', 'Controller',
  'signup과 login은 로그인 전에도 접근할 수 있습니다. permitAll은 인증 조건만 허용하며 CSRF·출처 검사까지 없애는 설정이 아닙니다.',
  '요청 경로 · 토큰 · 인증 상태', '검사를 통과한 요청', 'JSON을 DTO로 변환하고 @Valid로 검사합니다.', 'security');
n('signup-dto', '받은 JSON을 Signup DTO로 검사', 'dto', 'public record Signup(', 'condition', 2, 'Spring MVC', 'Signup DTO',
  'JSON의 이름·이메일·비밀번호·확인값을 Signup에 담습니다. @Valid와 DTO의 제약으로 기본 형식을 확인한 후 Controller 본문을 실행합니다.',
  '{ name, email, password, passwordConfirm }', 'AuthDtos.Signup input', 'Controller의 service.signup(input)으로 전달합니다.', 'contract');
n('signup-controller', 'Controller가 가입 처리를 맡깁니다', 'controller', 'var account=service.signup(input);', 'call', 3, 'Controller', 'Service',
  'Controller는 Service를 호출한 줄에서 Account 결과를 기다립니다. 아직 account 변수가 채워지지 않았고 다음 establish 줄도 실행되지 않았습니다.',
  'AuthDtos.Signup input', 'Service의 Account 반환을 기다림', 'Service 안으로 내려가 가입 규칙을 확인합니다.', 'layers');
n('signup-rules', '가입 규칙을 확인합니다', 'service', 'String name = input.name().trim();', 'condition', 3, 'Service', '가입 규칙',
  '이름의 앞뒤 공백을 없애고 길이를 검사합니다. password와 passwordConfirm이 다르면 ApiException을 던져 저장 경로를 중단합니다.',
  'Signup input', '검사를 통과한 name과 비밀번호', '이메일을 정규화합니다.', 'validation');
n('email', '이메일을 같은 기준으로 맞춥니다', 'service', 'public static String normalizeEmail(String email)', 'call', 4, 'Service', 'normalizeEmail',
  '앞뒤 공백을 제거하고 Locale.ROOT 기준 소문자로 변환합니다. signup뿐 아니라 로그인·계정 조회에 사용하는 이메일 기준입니다.',
  '예: "  Hello@Example.com  "', '"hello@example.com"', '정규화된 이메일로 중복 여부를 조회합니다.', 'unique');
n('exists', 'Repository에 중복 여부를 묻습니다', 'service', 'if (accounts.existsByEmail(email))', 'call', 4, 'Service', 'Repository',
  'existsByEmail은 Spring Data JPA가 구현하는 조회 메서드입니다. Service는 DB 결과가 돌아올 때까지 그 조건을 판단할 수 없습니다.',
  '정규화된 email', 'boolean 반환 대기', 'DB의 존재 여부가 true 또는 false로 돌아옵니다.', 'unique');
n('available', 'false가 돌아오면 가입을 계속', 'repository', 'boolean existsByEmail(String email);', 'return', 3, 'Repository', 'Service',
  'DB 조회 결과를 JPA가 boolean으로 반환합니다. false이면 Service의 중복 예외를 건너뛰고 저장할 Account를 준비합니다.',
  'DB의 조회 결과', 'false → 중복 없음', '비밀번호 해시를 만든 뒤 Account를 생성합니다.', 'unique');
n('duplicate', 'true이면 정상 저장 경로 중단', 'service', 'throw new ApiException(409,', 'error', 3, 'Service', '예외 처리',
  '중복 조회 결과가 true라서 409 예외를 던집니다. 해시 생성과 저장은 실행하지 않고 Controller의 establish도 실행하지 않습니다.',
  'existsByEmail(email) = true', 'ApiException(409, 메시지, "email")', 'ApiErrors.domain이 예외를 HTTP 응답으로 변환합니다.', 'unique');
n('hash', '원문 대신 저장할 해시를 만듭니다', 'encoder', 'public String encode(CharSequence raw)', 'call', 4, 'Service', 'Encoder',
  'passwords.encode가 실제 FlowPasswordEncoder로 연결됩니다. Spring scrypt 결과 앞에 형식 식별자 {scrypt}를 붙여 반환합니다.',
  '사용자가 입력한 비밀번호 원문', '파라미터·salt·결과를 담은 해시', '반환된 해시가 new Account의 세 번째 인자가 됩니다.', 'upgrade');
n('hash-back', '해시가 Service의 인자로 돌아옵니다', 'service', 'passwords.encode(input.password())', 'return', 3, 'Encoder', 'Service',
  'encode가 반환한 문자열은 이 코드에서 별도 변수에 저장하지 않고 new Account의 세 번째 인자로 사용합니다. 이제 생성자 실행으로 이어집니다.',
  'Encoder가 만든 해시 문자열', 'new Account(..., passwordHash)의 세 번째 인자', 'Account 생성자에 이름·이메일·해시를 전달합니다.', 'upgrade');
n('new-account', '해시를 받아 Account를 생성', 'account', 'public Account(String name, String email, String passwordHash)', 'call', 4, 'Service', 'Account 생성자',
  '이름·이메일·해시를 필드에 넣고 createdAt을 기록합니다. 아직 new만으로 DB에 저장되지는 않습니다. id는 DB 저장 때 생성됩니다.',
  'name · email · passwordHash', '새 Account 객체', 'Repository.saveAndFlush에 이 객체를 전달합니다.', 'contract');
n('account-built', '새 객체가 저장 호출의 인자가 됩니다', 'service', 'new Account(name,email,passwords.encode(input.password()))', 'return', 3, 'new Account', 'Service',
  '생성자에서 필드를 채우면 new 표현식의 결과가 새 객체 참조가 됩니다. 생성자가 명시적으로 return하는 코드는 없고 이 참조가 saveAndFlush의 인자로 쓰입니다.',
  '생성자가 채운 Account', 'saveAndFlush(account)의 인자', '이제 Repository의 저장 메서드를 호출합니다.', 'contract');
n('save', 'Account를 Repository에 넘깁니다', 'service', 'return accounts.saveAndFlush(new Account(', 'call', 4, 'Service', 'Repository',
  'JpaRepository의 기본 저장 기능을 사용합니다. saveAndFlush는 변경 SQL을 DB에 반영하지만 최종 트랜잭션 commit과 같은 뜻은 아닙니다.',
  '새 Account 객체', '저장 결과 반환 대기', 'DB는 users 테이블과 고유 제약에 따라 저장합니다.', 'transaction');
n('db', 'DB가 실제 저장 조건을 확인', 'schema', 'CONSTRAINT users_email_unique UNIQUE (email)', 'condition', 5, 'Repository', 'MySQL',
  'users 테이블에는 email UNIQUE 제약이 있습니다. 두 요청이 동시에 없음으로 조회해도 중복 INSERT를 DB가 허용하지 않도록 합니다.',
  'name · email · password_hash · created_at', '저장 결과와 AUTO_INCREMENT id', '저장된 Account가 Repository에서 Service로 돌아옵니다.', 'unique');
n('saved', '저장된 Account가 Service로 복귀', 'repository', 'extends JpaRepository<Account, Long>', 'return', 3, 'Repository', 'Service',
  'JpaRepository가 제공하는 saveAndFlush의 구현은 프로젝트에 직접 쓰여 있지 않습니다. 저장 결과의 Account가 Service의 return 값이 됩니다.',
  'DB 저장 결과', 'id를 가진 Account', 'Service 트랜잭션이 완료되면 Controller에 반환합니다.', 'transaction');
n('account-back', 'Controller의 account 변수가 채워짐', 'controller', 'var account=service.signup(input);', 'return', 2, 'Service', 'Controller',
  '이제 호출했던 줄로 결과가 돌아왔습니다. Service 트랜잭션이 완료된 뒤 Controller는 그 아래 establish를 실행합니다.',
  'Service가 반환한 Account', 'Controller의 account 변수', 'establish(account.getEmail(), input.password(), false, req, res)', 'transaction');
n('establish', '저장 후 자동 로그인으로 다시 내려감', 'controller', 'establish(account.getEmail(),input.password(),false,req,res);', 'call', 3, 'Controller', 'establish',
  '가입은 기본 1일 정책을 사용하므로 remember=false를 전달합니다. 계정 저장과 이 자동 로그인은 하나의 DB 트랜잭션으로 묶여 있지 않습니다.',
  '저장한 이메일 · 입력 비밀번호 · false · req · res', 'establish는 void → 완료만 기다림', 'AuthenticationManager로 이메일·비밀번호를 검증합니다.', 'transaction');
n('authenticate', '인증 관리자에게 검증 요청', 'controller', 'Authentication auth=authenticationManager.authenticate(', 'call', 4, 'establish', '인증 관리자',
  '미검증 토큰에 이메일·비밀번호를 담아 authenticate에 전달합니다. Spring Provider가 조회·검증하고 성공한 Authentication을 반환합니다.',
  'UsernamePasswordAuthenticationToken.unauthenticated(email,password)', '인증된 Authentication 또는 예외', '성공한 뒤에만 세션 설정을 실행합니다.', 'di');
n('session-id', '세션을 확보하고 식별자를 교체', 'controller', 'req.getSession();req.changeSessionId();', 'state', 3, 'establish', '세션',
  'getSession은 기존 세션을 가져오거나 없으면 만듭니다. 로그인 시 세션 식별자를 교체하고 remember에 따라 1일·7일 기간을 정합니다.',
  '인증 성공 결과 · remember', '교체된 세션 ID · seconds', '쿠키 유지 기간, 유휴 만료와 절대 만료를 설정합니다.', 'session');
n('deadline', '유휴 만료와 절대 만료 설정', 'controller', 'req.getSession().setMaxInactiveInterval(seconds);', 'state', 3, 'establish', '세션',
  '유휴 만료는 요청이 없었던 기간입니다. DEADLINE은 계속 사용해도 로그인 시점부터 정한 최대 기간 뒤 종료하도록 기록한 시각입니다.',
  'seconds와 현재 시각', '세션 유휴 기간 · 절대 만료 시각', '기존 CSRF 토큰을 제거하고 인증 컨텍스트를 저장합니다.', 'session');
n('rotate-csrf', '로그인 전의 CSRF 토큰 제거', 'controller', 'new HttpSessionCsrfTokenRepository().saveToken(null,req,res);', 'state', 3, 'establish', '세션',
  '인증 상태가 바뀌었으므로 기존 토큰을 제거합니다. 여기서 새 토큰 문자열을 반환하는 것이 아니라 이후 요청에서 새 토큰을 사용하도록 합니다.',
  '기존 CSRF 토큰 · req · res', '기존 토큰 제거', '새 SecurityContext에 인증 결과를 저장합니다.', 'security');
n('context', '인증 정보를 다음 요청에도 남깁니다', 'controller', 'var context=SecurityContextHolder.createEmptyContext();', 'state', 3, 'establish', '인증 컨텍스트',
  '새 SecurityContext에 auth를 넣고 현재 요청에 설정합니다. contexts.saveContext가 세션에 기록하여 다음 요청에서 인증 정보를 복원할 수 있게 합니다.',
  '인증된 Authentication', '세션에 저장된 SecurityContext', 'establish가 끝나면 호출했던 Controller 위치로 돌아갑니다.', 'session');
n('established', 'void 함수 종료 후 다음 줄 실행', 'controller', 'contexts.saveContext(context,req,res);', 'return', 2, 'establish', 'Controller',
  'establish는 사용자 객체를 반환하지 않습니다. 정상 종료하면 호출했던 위치 아래로 이어집니다. 가입은 이미 받은 account로 응답을 만듭니다.',
  '인증·세션 저장 정상 종료', '반환값 없음(void)', 'Controller가 UserView와 UserResponse를 만듭니다.', 'layers');
n('view', '공개할 계정 정보만 선택', 'dto', 'public record UserView(Long id, String name, String email, Instant createdAt)', 'call', 3, 'Controller', '응답 DTO',
  'UserView.from은 Account에서 id·name·email·createdAt만 꺼냅니다. UserResponse가 user 항목으로 감쌉니다. passwordHash는 응답에 포함되지 않습니다.',
  'Account 객체', 'UserResponse(UserView)', 'Controller가 상태 코드와 함께 JSON으로 응답합니다.', 'contract');
n('created', '201과 사용자 JSON이 서버 밖으로', 'controller', 'return ResponseEntity.status(201).body(', 'return', 1, 'Controller', 'API',
  'Spring이 응답 DTO를 JSON으로 직렬화합니다. 세션 쿠키도 응답에 작성됩니다. Java의 Account 객체 자체가 네트워크를 건너가는 것은 아닙니다.',
  'UserResponse', 'HTTP 201 · { user: { id, name, email, createdAt } }', '프론트 request가 응답 본문을 JSON으로 읽습니다.', 'contract');
n('json', '응답을 읽고 상태를 확인', 'api', 'const result = await response.json()', 'return', 0, '서버 응답', 'request',
  'response.json()을 기다린 뒤 response.ok를 확인합니다. 성공 JSON을 반환하면 post와 authApi를 거쳐 화면의 await로 돌아갑니다.',
  'HTTP Response', 'UserResponse 형태의 JSON 객체', 'AuthPage의 await가 끝나고 result에 결과가 들어갑니다.', 'contract');
n('await-back', '멈춰 있던 submit이 이어집니다', 'page', 'const result = signup ? await authApi.signup(', 'return', 0, 'authApi', 'submit',
  '서버 응답을 받은 뒤 같은 submit 함수의 다음 줄을 실행합니다. result.user는 true가 아니라 사용자 정보 객체입니다.',
  'UserResponse JSON', 'result.user 객체', '다음 줄 setUser(result.user)를 실행합니다.', 'async');
n('set-user', 'App이 공유한 user 상태 변경', 'page', 'setUser(result.user);', 'state', 0, 'AuthPage', 'App',
  'useAuth로 가져온 setUser는 App의 상태 변경 함수입니다. 새 사용자 상태를 저장하면 React가 이 상태를 읽는 화면을 다시 계산합니다.',
  'result.user', 'App의 user = 사용자 객체', 'finally로 busy를 해제하고 재렌더링된 AuthPage가 user를 확인합니다.', 'refresh');
n('finally', '성공·실패 모두 처리 중 표시 해제', 'page', '} finally { setBusy(false); }', 'state', 0, 'submit', '버튼',
  'try 성공 또는 catch 처리 뒤 finally가 실행됩니다. busy=false는 처리 종료입니다. 실패했다면 다시 제출할 수 있고, 성공했다면 사용자 상태에 따라 이동합니다.',
  '요청 종료', 'busy = false', '성공 시 재렌더링의 if(user), 실패 시 오류 화면을 유지합니다.', 'async');
n('navigate', '사용자 정보가 있으므로 /app으로', 'page', 'if (user) return <Navigate to="/app" replace />;', 'state', 0, 'AuthPage', 'WorkspacePage',
  'React가 AuthPage를 다시 계산했을 때 user 객체가 있어 Navigate를 반환합니다. /app 주소에 연결된 WorkspacePage가 계정 정보를 표시합니다.',
  '공유된 user 객체', '주소 /app · 내 공간 화면', '로그인 흐름 완료. 다음 요청은 세션 쿠키를 사용합니다.', 'refresh');

n('domain-error', '서비스 예외를 HTTP 오류로 변환', 'errors', 'ResponseEntity<?> domain(ApiException ex)', 'error', 1, 'ApiException', 'ApiErrors',
  'Service에서 던진 상태 코드·메시지·field를 읽어 JSON 응답을 만듭니다. Controller의 남은 정상 코드를 실행하는 것이 아닙니다.',
  'ApiException', '409 · { message, field: "email" }', '프론트 request가 비정상 응답을 오류로 바꿉니다.', 'errors');
n('api-error', '오류 응답을 ApiError로 전달', 'api', 'if (!response.ok) throw new ApiError(', 'error', 0, 'request', 'submit의 catch',
  'fetch는 HTTP 401이나 409만으로 예외를 던지지 않습니다. 이 함수가 response.ok를 확인해 상태 코드와 field를 가진 ApiError를 던집니다.',
  '비정상 HTTP 상태와 JSON', 'ApiError(message, status, field)', 'AuthPage의 catch로 이동합니다.', 'errors');
n('field-error', '해당 입력칸 아래 오류 표시', 'page', 'if (error instanceof ApiError && error.field)', 'error', 0, 'catch', '입력칸',
  'email 같은 field가 있으면 errors 객체에 메시지를 저장하고 해당 입력칸으로 커서를 옮깁니다. setUser는 실행되지 않았습니다.',
  'field가 있는 ApiError', '입력별 errors', 'finally에서 busy=false로 복구합니다.', 'errors');
n('message-error', '전체 오류 메시지를 표시', 'page', 'else setMessage(error instanceof Error ?', 'error', 0, 'catch', '화면',
  '틀린 비밀번호처럼 특정 입력칸을 지정하지 않은 오류는 전체 메시지로 표시합니다. 사용자 상태는 로그인 성공으로 바뀌지 않습니다.',
  'field 없는 ApiError', '전체 message', 'finally에서 busy=false가 되어 다시 시도할 수 있습니다.', 'errors');

n('login-dto', '로그인 입력과 선택값 검사', 'dto', 'public record Login(', 'condition', 2, 'Spring MVC', 'Login DTO',
  '이메일과 비밀번호 형식을 검사하고 remember를 Boolean으로 받습니다. 생략된 remember도 받을 수 있으며 Controller가 true인 경우만 유지 옵션을 켭니다.',
  '{ email, password, remember? }', 'AuthDtos.Login input', 'Controller.login에서 establish를 호출합니다.', 'validation');
n('login-start', '일반 로그인도 establish로', 'controller', 'establish(AuthService.normalizeEmail(input.email())', 'call', 3, 'Controller.login', 'establish',
  '이메일을 정규화하고 remember가 true인지 판단해 establish에 전달합니다. 가입과 같은 인증·세션 설정 함수를 재사용합니다.',
  '정규화된 이메일 · 비밀번호 · remember', '인증 검증 시작', 'AuthenticationManager.authenticate로 내려갑니다.', 'di');
n('provider', '주입된 인증 관리자와 Provider', 'security', '@Bean AuthenticationManager authenticationManager(', 'call', 4, 'AuthenticationManager', 'Provider',
  '이 코드는 요청 때 실행되는 검증 본문이 아니라 서버 시작 시 객체를 연결하는 설정입니다. ProviderManager는 DaoAuthenticationProvider에 인증을 맡깁니다.',
  'UserDetailsService · Encoder · UpgradeService', '준비된 AuthenticationManager', '요청 시 Provider가 UserDetailsService를 호출합니다.', 'di');
n('user-load', '이메일로 계정을 조회합니다', 'security', 'return email -> accounts.findByEmail(', 'call', 5, 'Provider', 'Repository',
  '등록된 람다가 로그인 요청 때 실행되어 DB 계정을 조회합니다. 계정이 없으면 UsernameNotFoundException이 발생해 인증 실패로 처리됩니다.',
  '정규화된 이메일', 'Optional<Account>', '있으면 보안용 UserDetails로 변환합니다.', 'di');
n('user-details', '조회 결과를 검증용 사용자 정보로', 'security', '.map(a -> User.withUsername(a.getEmail())', 'return', 4, 'Repository', 'Provider',
  '이메일을 username으로, 저장된 해시를 password로, USER를 역할로 설정합니다. 여기서는 아직 입력 비밀번호를 비교하지 않았습니다.',
  'Account의 email · passwordHash', 'UserDetails', 'Encoder.matches로 실제 비밀번호 검증을 요청합니다.', 'di');
n('matches', '입력 원문과 저장 해시 비교', 'encoder', 'public boolean matches(CharSequence raw, String stored)', 'condition', 5, 'Provider', 'Encoder',
  '신규 {scrypt} 형식이면 저장된 파라미터로 검증합니다. 이전 형식이면 당시 salt 해석과 비용으로 검증합니다. 원문을 DB에 저장하지 않습니다.',
  '입력 비밀번호 raw · DB의 stored 해시', '일치 true 또는 불일치 false', '실패하면 인증 예외, 성공하면 해시 갱신 필요 여부를 확인합니다.', 'upgrade');
n('wrong-password', '불일치하면 인증을 완료하지 않음', 'errors', 'ResponseEntity<?> unauthorized(AuthenticationException ex)', 'error', 2, '인증 실패', 'ApiErrors',
  'Provider가 인증 실패 예외를 내면 ApiErrors가 401과 공통 오류 메시지를 보냅니다. establish의 세션 ID 교체·인증 저장까지 진행하지 않습니다.',
  'AuthenticationException', '401 · 이메일 또는 비밀번호가 올바르지 않습니다.', 'API 클라이언트의 오류 경로로 돌아갑니다.', 'errors');
n('upgrade-check', '해시 정책을 바꿔야 할까요?', 'encoder', 'public boolean upgradeEncoding(String stored)', 'condition', 4, 'Provider', 'Encoder',
  '비밀번호 검증이 성공한 뒤 저장된 형식과 비용을 기준으로 재생성 필요 여부를 판단합니다. 현재 정책의 해시는 매번 다시 저장하지 않습니다.',
  '저장된 비밀번호 해시', '갱신 필요 여부 boolean', '필요한 경우 새 해시를 생성해 UpgradeService에 전달합니다.', 'upgrade');
n('new-hash', '정상 인증 뒤 새 형식 생성', 'encoder', 'return CURRENT_PREFIX + current.encode(raw);', 'call', 5, 'Provider', 'Encoder',
  '입력한 비밀번호가 맞다는 확인 뒤 새 해시를 만듭니다. 잘못된 비밀번호의 해시로 DB를 갱신하는 경로가 아닙니다.',
  '검증에 성공한 비밀번호 원문', '새 {scrypt} 해시', 'UserDetailsPasswordService에 갱신을 요청합니다.', 'upgrade');
n('upgrade-save', '이전 값이 그대로일 때만 갱신', 'upgrade', 'int updated = accounts.updatePasswordHashIfUnchanged(', 'call', 5, 'UpgradeService', 'Repository',
  '조회한 이전 해시를 UPDATE 조건에 함께 전달합니다. 조회 이후 다른 요청이 비밀번호를 바꿨다면 덮어쓰지 않기 위한 조건입니다.',
  '이메일 · 이전 해시 · 새 해시', 'DB 갱신 행 수', '정확한 이전 해시 비교 SQL을 실행합니다.', 'upgrade');
n('upgrade-sql', '대소문자까지 정확히 비교하는 SQL', 'repository', '@Query(value = "UPDATE users SET password_hash=:nextHash', 'condition', 6, 'Repository', 'MySQL',
  'CAST(... AS BINARY)로 해시를 정확히 비교합니다. 이메일과 이전 해시가 모두 맞는 행만 새 해시로 바꿉니다.',
  'email · previousHash · nextHash', '일치하면 1행, 아니면 0행', '갱신 행 수가 UpgradeService로 반환됩니다.', 'upgrade');
n('upgrade-back', '갱신 결과가 인증 과정으로 복귀', 'upgrade', 'return User.withUserDetails(user).password(newPassword).build();', 'return', 4, 'UpgradeService', 'Provider',
  'updated=1일 때 새 해시를 담은 UserDetails를 반환합니다. 이 서비스의 트랜잭션이 완료된 뒤 인증 성공 결과를 만들 수 있습니다.',
  'updated = 1', '새 해시를 가진 UserDetails', '인증된 Authentication이 Controller로 돌아갑니다.', 'upgrade');
n('upgrade-race', '다른 요청이 바꿨다면 예외로 종료', 'upgrade', 'if (updated != 1)', 'error', 4, 'UpgradeService', '인증 실패',
  '이전 값이 맞지 않아 갱신하지 못하면 CredentialsExpiredException을 던집니다. 최신 비밀번호를 덮어쓰지 않고 이 로그인의 완료를 막습니다.',
  'updated != 1', 'CredentialsExpiredException', 'ApiErrors의 인증 예외 처리에서 401 응답으로 바뀝니다.', 'upgrade');
n('authenticated', '검증 결과가 auth 변수로 돌아옴', 'controller', 'Authentication auth=authenticationManager.authenticate(', 'return', 3, '인증 관리자', 'establish',
  'Authentication은 true가 아니라 인증된 사용자·권한 등을 가진 객체입니다. 이 반환이 성공한 다음 줄에서 세션을 설정합니다.',
  'Provider의 인증 성공 결과', 'Authentication auth', 'req.getSession()과 changeSessionId()를 실행합니다.', 'di');
n('login-account', '인증 후 응답할 계정을 다시 조회', 'controller', 'service.account(AuthService.normalizeEmail(input.email()))', 'call', 3, 'Controller.login', 'Service',
  'establish가 끝난 뒤 login의 다음 줄입니다. 인증용 UserDetails를 그대로 공개하지 않고, 계정 데이터를 다시 조회해 UserView로 변환합니다.',
  '정규화된 이메일', 'Account 조회 대기', 'Service.account → Repository.findByEmail로 내려갑니다.', 'contract');
n('account-read', '이메일로 Account를 읽습니다', 'service', 'return accounts.findByEmail(email).orElseThrow(', 'call', 4, 'Service', 'Repository',
  '조회 전용 트랜잭션에서 계정을 찾습니다. 없으면 ApiException(401)을 던집니다. readOnly는 쓰기 권한을 차단하는 보안 설정이라는 뜻은 아닙니다.',
  '로그인된 이메일', 'Account 또는 401 예외', '정상 결과가 Service를 거쳐 Controller로 반환됩니다.', 'transaction');
n('account-read-back', '조회한 계정이 Controller로 복귀', 'service', 'public Account account(String email)', 'return', 2, 'Repository · Service', 'Controller',
  'Optional에서 꺼낸 Account를 반환합니다. 이 객체를 받은 Controller가 UserView.from을 실행하고 user 항목으로 감쌉니다.',
  'DB에서 찾은 Account', 'Account 반환', 'UserView와 UserResponse 생성 후 HTTP 응답합니다.', 'contract');
n('login-response', '로그인 성공 응답 반환', 'controller', 'return new AuthDtos.UserResponse(AuthDtos.UserView.from(service.account(AuthService.normalizeEmail(input.email()))));', 'return', 1, 'Controller', 'API',
  '일반 로그인은 기본 200 응답으로 사용자 JSON을 반환합니다. 가입의 201과 구분됩니다. 이후 프론트의 결과 처리 경로는 같습니다.',
  'UserResponse', 'HTTP 200 · { user }', 'request의 JSON 처리 → submit의 await로 돌아갑니다.', 'contract');

n('app-initial', '처음에는 아직 로그인 여부를 몰라요', 'app', 'const [user, setUser] = useState<User | null>(null);', 'state', 0, 'main.tsx', 'App',
  '처음 user=null은 미인증 확정이 아닙니다. loaded=false와 함께 계정 확인 중 화면을 보여 주고 서버 확인을 시작합니다.',
  '새 페이지 접속', 'user=null · loaded=false', 'useEffect가 refresh를 호출합니다.', 'refresh');
n('effect', '처음 붙은 뒤 refresh 호출', 'app', 'void refresh();', 'call', 1, 'useEffect', 'refresh',
  'useEffect는 처음 화면이 붙은 뒤 실행됩니다. 아래 visible은 함수를 정의하고 이벤트에 등록하는 코드이며 정의 즉시 다시 호출하지 않습니다.',
  'App의 첫 마운트', 'refresh() 실행', 'refresh 안의 authApi.me()를 호출합니다.', 'refresh');
n('me-call', '현재 세션의 사용자 요청', 'api', "me: () => request<UserResponse>('me')", 'call', 2, 'App', 'API',
  'GET /api/auth/me를 보냅니다. 브라우저의 같은 출처 세션 쿠키가 포함됩니다. 이메일과 비밀번호를 다시 보내는 로그인 요청이 아닙니다.',
  'GET /api/auth/me · 쿠키', '서버 응답 대기', '서버가 세션 인증 정보를 복원합니다.', 'session');
n('restore', '세션 저장소에서 인증 정보를 복원', 'security', 'return new HttpSessionSecurityContextRepository();', 'call', 3, '보안 필터', '세션 저장소',
  'SecurityConfig가 연결한 저장소를 Spring Security가 사용합니다. 세션 쿠키로 찾은 세션에서 이전에 저장한 SecurityContext를 읽습니다.',
  '세션 쿠키와 서버 세션', '복원된 인증 정보 또는 미인증', '절대 만료 시각과 API 접근 조건을 확인합니다.', 'session');
n('expiry', '계속 사용했어도 절대 만료 확인', 'filter', 'if (session != null && session.getAttribute(DEADLINE)', 'condition', 3, '요청 필터', '세션',
  'DEADLINE이 현재 시각보다 이전이면 로그아웃 처리합니다. 이 GET 요청에는 POST용 출처·시도 횟수 검사를 적용하지 않습니다.',
  '세션의 만료 시각 · 현재 시각', '유효하거나 만료된 세션', '/api/**의 인증 조건으로 이어갑니다.', 'session');
n('me-access', '/me는 로그인한 사용자만 통과', 'security', '.requestMatchers("/api/**").authenticated()', 'condition', 3, '보안 필터', '접근 검사',
  '/me는 permitAll 목록에 없으므로 /api/** 규칙에 걸립니다. 인증이 없으면 여기서 401을 응답하고 Controller.me를 실행하지 않습니다.',
  '현재 요청의 인증 상태', '로그인 상태이면 허용', '허용된 경우에만 Controller.me로 이동합니다.', 'security');
n('me-controller', '인증 객체에서 이메일을 읽기', 'controller', '@GetMapping("/me")', 'call', 3, '보안 필터', 'Controller.me',
  'Spring이 현재 요청의 Authentication을 매개변수로 전달합니다. auth.getName()은 이 프로젝트에서 username으로 설정한 이메일입니다.',
  'Authentication auth', '인증된 이메일', 'service.account(auth.getName())을 호출합니다.', 'session');
n('me-response', '계정 정보를 user 항목으로 반환', 'controller', 'return new AuthDtos.UserResponse(AuthDtos.UserView.from(service.account(auth.getName())));', 'return', 1, 'Controller.me', 'API',
  'DB에서 받은 Account를 UserView로 바꾸고 UserResponse로 감싸 응답합니다. 클라이언트가 받을 user 객체의 생성 위치입니다.',
  'Account', 'HTTP 200 · { user }', 'API의 JSON이 App.refresh의 result로 돌아갑니다.', 'contract');
n('refresh-user', '결과가 refresh로 돌아와 user 갱신', 'app', 'try { const result = await authApi.me();', 'return', 0, 'API', 'App.refresh',
  'await 다음에서 setUser(result.user)를 실행하고 오류 메시지를 비웁니다. user 상태가 바뀌면 React가 화면을 다시 계산합니다.',
  'UserResponse', 'user = 사용자 정보 객체', 'finally에서 loaded=true로 확인 종료를 기록합니다.', 'refresh');
n('loaded', '성공·실패와 별개로 확인 종료', 'app', 'finally { setLoaded(true); }', 'state', 0, 'refresh', 'App',
  'loaded는 확인 작업이 끝났는지 나타냅니다. user는 사용자, error는 오류 메시지입니다. 서로 다른 의미를 가진 세 상태입니다.',
  '서버 확인 종료', 'loaded = true', '오류가 없으면 경로별 화면 선택으로 진행합니다.', 'refresh');
n('root-route', '/에서 사용자 상태로 목적지 선택', 'app', '<Route path="/app"', 'state', 0, 'App', 'Routes',
  '현재 주소가 /이면 Navigate가 user 유무로 /app 또는 /login을 선택합니다. Route는 주소에 화면을 연결하고 Navigate가 주소를 바꿉니다.',
  '현재 주소 / · user 상태', 'user 있음 → /app, 없음 → /login', '선택한 주소에 맞는 컴포넌트를 표시합니다.', 'refresh');
n('workspace', '내 계정 화면을 표시합니다', 'workspace', 'const { user, setUser } = useAuth();', 'state', 0, 'Routes', 'WorkspacePage',
  '공유된 사용자 정보를 읽어 이름·이메일·가입일을 표시합니다. user가 없다면 이 컴포넌트도 /login으로 이동시킵니다.',
  '공유된 user', '내 공간 화면', '이후 페이지가 다시 보이면 refresh로 상태를 재확인합니다.', 'refresh');
n('unauthorized', 'Controller 전에 401 응답', 'security', '.authenticationEntryPoint((req,res,ex)', 'error', 2, '접근 검사', 'API',
  '인증이 없거나 만료된 보호 API 요청에는 401 JSON을 직접 응답합니다. me의 계정 조회는 실행되지 않습니다.',
  '미인증 /api/auth/me', '401 · 로그인이 필요합니다.', 'request가 ApiError로 바꾸어 refresh의 catch에 전달합니다.', 'security');
n('refresh-401', '401은 미인증 상태로 처리', 'app', 'catch (error) { if (error instanceof ApiError && error.status === 401)', 'error', 0, 'ApiError(401)', 'refresh의 catch',
  '로그인하지 않은 것은 계정 확인의 정상적인 결과일 수 있어 user=null로 두고 오류 메시지는 비웁니다. 다른 오류와 구분합니다.',
  'ApiError.status = 401', 'user=null · error=""', 'finally에서 loaded=true, / 경로는 /login을 선택합니다.', 'refresh');
n('network', '연결 실패는 미인증과 다릅니다', 'api', "catch { throw new ApiError('서버에 연결할 수 없습니다.", 'error', 1, 'fetch', 'refresh',
  '네트워크 요청 자체가 실패하면 status=0의 ApiError를 던집니다. 이 학습 사이트는 코드를 설명하는 것이며 실제 Flow API를 호출하지 않습니다.',
  '응답을 받지 못한 연결 오류', 'ApiError(status=0)', 'refresh의 catch가 오류 메시지를 저장합니다.', 'errors');
n('refresh-network', '서버 오류를 로그인 화면으로 숨기지 않음', 'app', "else setError(error instanceof Error ? error.message", 'error', 0, 'refresh의 catch', 'App.error',
  '401이 아닌 오류는 error에 메시지를 저장합니다. finally에서 loaded=true가 되더라도 오류가 남아 있으면 계정 확인 실패 화면을 유지합니다.',
  '연결 또는 서버 오류', 'error 메시지', '다시 시도 버튼으로 refresh를 재호출할 수 있습니다.', 'refresh');
n('error-screen', '오류와 다시 시도 화면 유지', 'app', 'if (!loaded || error) return', 'state', 0, 'App', '오류 화면',
  'loaded=true여도 error가 있으면 여기서 반환합니다. 라우팅 코드로 내려가지 않습니다. 다시 시도 버튼이 refresh를 호출합니다.',
  'loaded=true · error 있음', '오류 메시지 · 다시 시도 버튼', '재시도 성공 시 error를 비우고 경로 화면으로 진행합니다.', 'refresh');

export const steps: Record<string, Step> = Object.fromEntries(all.map(step => [step.id, step]));
steps['rotate-csrf'].ref.scope = 'private void establish';
steps.authenticate.related = { lesson: 'login', step: 'provider', label: '인증 내부 흐름 펼쳐 보기' };
steps.context.related = { lesson: 'session', step: 'restore', label: '다음 요청에서 복원되는 과정' };
steps.navigate.related = { lesson: 'session', step: 'app-initial', label: '다시 접속하면 어떻게 될까?' };

const start = ['form', 'input', 'client-check', 'busy', 'csrf-call', 'csrf-return', 'post', 'origin', 'security-pass'];
const signupToExists = [...start, 'signup-dto', 'signup-controller', 'signup-rules', 'email', 'exists'];
const sessionSave = ['session-id', 'deadline', 'rotate-csrf', 'context', 'established'];
const clientSuccess = ['json', 'await-back', 'set-user', 'finally', 'navigate'];
const loginToMatches = [...start, 'login-dto', 'login-start', 'authenticate', 'provider', 'user-load', 'user-details', 'matches'];
const loginEnd = ['authenticated', ...sessionSave, 'login-account', 'account-read', 'account-read-back', 'view', 'login-response', ...clientSuccess];
const meToAccess = ['app-initial', 'effect', 'me-call', 'restore', 'expiry', 'me-access'];

export const lessons: Lesson[] = [
  { id: 'signup', number: '01', title: '회원가입', subtitle: '계정을 만들고, 돌아오는 길', endpoint: 'POST /api/auth/signup',
    introduction: '입력 한 번이 여러 파일을 지나 계정과 로그인 상태가 되는 과정. 호출한 곳으로 돌아온 다음 줄까지 따라가 봅니다.',
    scenarios: [
      { id: 'success', label: '정상 가입', summary: '새 이메일로 가입하고 자동 로그인에 성공하는 경로입니다.', steps: [...signupToExists, 'available', 'hash', 'hash-back', 'new-account', 'account-built', 'save', 'db', 'saved', 'account-back', 'establish', 'authenticate', 'authenticated', ...sessionSave, 'view', 'created', ...clientSuccess] },
      { id: 'duplicate', label: '이메일 중복', summary: '중복 조회에서 true가 돌아오면 저장과 자동 로그인 없이 오류로 되돌아갑니다.', steps: [...signupToExists, 'duplicate', 'domain-error', 'api-error', 'field-error', 'finally'] },
      { id: 'invalid', label: '입력 오류', summary: '확인 비밀번호 등이 틀리면 서버 요청 전에 return합니다. try의 finally까지 가지 않습니다.', steps: ['form', 'input', 'client-check', 'invalid'] },
    ] },
  { id: 'login', number: '02', title: '로그인', subtitle: '검증하고, 세션에 기억하기', endpoint: 'POST /api/auth/login',
    introduction: 'Spring에 연결한 조회와 비밀번호 검증이 어떻게 사용되는지, 인증 결과가 세션에 남는 순간까지 읽습니다.',
    scenarios: [
      { id: 'success', label: '정상 로그인', summary: '현재 형식의 비밀번호가 맞고 해시를 갱신할 필요가 없는 경로입니다.', steps: [...loginToMatches, 'upgrade-check', ...loginEnd] },
      { id: 'wrong', label: '비밀번호 불일치', summary: '비밀번호 검증이 실패하면 세션을 설정하지 않고 401로 응답합니다.', steps: [...loginToMatches, 'wrong-password', 'api-error', 'message-error', 'finally'] },
      { id: 'upgrade', label: '이전 해시 갱신', summary: '정상 인증 뒤 이전 해시를 새 형식으로 갱신하고 인증 결과를 반환합니다.', steps: [...loginToMatches, 'upgrade-check', 'new-hash', 'upgrade-save', 'upgrade-sql', 'upgrade-back', ...loginEnd] },
      { id: 'race', label: '갱신 중 값 변경', summary: '조회 이후 비밀번호가 바뀌었다면 갱신을 거부합니다. 정상 요청도 재시도가 필요할 수 있습니다.', steps: [...loginToMatches, 'upgrade-check', 'new-hash', 'upgrade-save', 'upgrade-sql', 'upgrade-race', 'wrong-password', 'api-error', 'message-error', 'finally'] },
    ] },
  { id: 'session', number: '03', title: '다시 접속하기', subtitle: '쿠키에서 사용자 화면까지', endpoint: 'GET /api/auth/me',
    introduction: '새로고침했는데도 로그인한 사용자를 알아보는 이유. 세션 복원과 화면 상태의 차이를 연결합니다.',
    scenarios: [
      { id: 'success', label: '로그인 유지', summary: '주소 /로 접속했고 세션이 유효한 상황입니다. 계정 조회 후 /app으로 이동합니다.', steps: [...meToAccess, 'me-controller', 'account-read', 'account-read-back', 'view', 'me-response', 'json', 'refresh-user', 'loaded', 'root-route', 'workspace'] },
      { id: 'expired', label: '미인증 · 만료', summary: '인증 정보가 없거나 만료되면 Controller 전에 401을 반환하고 로그인 화면으로 이동합니다.', steps: [...meToAccess, 'unauthorized', 'api-error', 'refresh-401', 'loaded', 'root-route'] },
      { id: 'network', label: '서버 연결 실패', summary: '연결 실패는 로그아웃으로 취급하지 않습니다. 오류 화면에서 재시도할 수 있습니다.', steps: ['app-initial', 'effect', 'me-call', 'network', 'refresh-network', 'loaded', 'error-screen'] },
    ] },
];

export function findLesson(id: string) { return lessons.find(lesson => lesson.id === id) ?? lessons[0]; }
export function findScenario(lesson: Lesson, id: string) { return lesson.scenarios.find(scenario => scenario.id === id) ?? lesson.scenarios[0]; }
export function selectionFromHash(hash: string) {
  const parts = hash.replace(/^#/, '').split('/');
  const lesson = findLesson(parts[0]);
  const scenario = findScenario(lesson, parts[1]);
  const step = scenario.steps.includes(parts[2]) ? parts[2] : scenario.steps[0];
  return { lesson: lesson.id, scenario: scenario.id, step };
}
