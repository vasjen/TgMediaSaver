export type TranslationDict = {
  nav: {
    dashboard: string; settings: string; communities: string; parser: string;
    reports: string; parserRunning: string; parserIdle: string;
  };
  common: {
    save: string; cancel: string; delete: string; add: string; edit: string;
    loading: string; error: string; success: string; reset: string; refresh: string;
    back: string; confirm: string; none: string; active: string; disabled: string;
    yes: string; no: string;
  };
  dashboard: {
    title: string; subtitle: string; totalTracks: string; downloaded: string;
    runs: string; successful: string; errors: string; failedSessions: string;
    lastRun: string; neverRan: string; parserControl: string; parserRunning: string;
    parserIdle: string; start: string; stop: string; details: string;
  };
  settings: {
    title: string; subtitle: string; telegram: string; apiId: string; apiIdHint: string;
    apiHash: string; phoneNumber: string; downloadPath: string; downloadPathHint: string;
    saveSettings: string; authorization: string; authorized: string; notAuthorized: string;
    authHint: string; getCode: string; sendingTo: string; sendCode: string;
    codeFromTelegram: string; password2fa: string; password2faHint: string;
    confirmCode: string; reauthorize: string; clearAuth: string; clearAuthConfirm: string;
    authCleared: string; settingsSaved: string; proxyTitle: string; proxyHint: string;
    proxyHost: string; proxyPort: string; authOptional: string; proxyLogin: string;
    proxyPassword: string; proxyPasswordSaved: string; proxyPasswordHint: string;
    mtProtoSecret: string; mtProtoSecretHint: string; apiIdRequired: string;
    proxyHostRequired: string; languageTitle: string; themeTitle: string;
    themeDark: string; themeLight: string; appearance: string; appearanceSubtitle: string;
    proxyDisabledHint: string; saveHint: string;
    testConnection: string; testConnectionChecking: string;
    testConnectionOk: string; testConnectionFail: string;
  };
  communities: {
    title: string; subtitle: string; addFirst: string; noCommunities: string;
    addCommunity: string; editCommunity: string; name: string; namePlaceholder: string;
    channelUsername: string; channelUsernamePlaceholder: string; channelUsernameHint: string;
    customPath: string; customPathPlaceholder: string; customPathHint: string;
    isActive: string; status: string; path: string; lastParsed: string; neverParsed: string;
    actions: string; enable: string; disable: string; deleteTitle: string;
    deleteWarning: string; saveError: string; community: string; communities: string;
  };
  parser: {
    title: string; subtitle: string; control: string; running: string; stopped: string;
    startParsing: string; stop: string; currentSession: string; found: string;
    downloaded: string; errorsCount: string; noActiveSession: string; waitingData: string;
    options: string; changed: string; includeHistory: string; includeHistoryHint: string;
    forceRedownload: string; forceRedownloadHint: string; formatFilter: string;
    allFormats: string; includeOnly: string; excludeSelected: string;
    downloadFormats: string; excludeFormats: string; selectAtLeastOne: string;
    dateRange: string; dateRangeHint: string; dateFrom: string; dateTo: string;
    trackLimit: string; trackLimitHint: string; delay: string; sessionLog: string;
    autoRefresh: string; waitingLogs: string; startToSeeLogs: string;
    startError: string; stopError: string;
  };
  reports: {
    title: string; subtitle: string; totalTracks: string; totalRuns: string;
    successful: string; failed: string; sessionHistory: string; allStatuses: string;
    noSessions: string; started: string; status: string; found: string; downloaded: string;
    errors: string; duration: string; downloadedTracks: string; noTracksInSession: string;
    log: string; sessions: string; moreTracksHidden: string; prev: string; next: string;
    statusCompleted: string; statusFailed: string; statusRunning: string; statusCancelled: string;
  };
};

export type TranslationKey = TranslationDict;

const en: TranslationDict = {
  nav: {
    dashboard: 'Dashboard', settings: 'Configuration', communities: 'Communities',
    parser: 'Parser', reports: 'History',
    parserRunning: 'Parser is running', parserIdle: 'Parser is idle',
  },
  common: {
    save: 'Save', cancel: 'Cancel', delete: 'Delete', add: 'Add', edit: 'Edit',
    loading: 'Loading...', error: 'Error', success: 'Success', reset: 'Reset',
    refresh: 'Refresh', back: 'Back', confirm: 'Confirm', none: 'None',
    active: 'Active', disabled: 'Disabled', yes: 'Yes', no: 'No',
  },
  dashboard: {
    title: 'Overview', subtitle: 'Statistics and quick actions',
    totalTracks: 'Total tracks', downloaded: 'downloaded',
    runs: 'Runs', successful: 'successful', errors: 'Errors',
    failedSessions: 'failed sessions', lastRun: 'Last run', neverRan: 'Never',
    parserControl: '🤖 Parser control',
    parserRunning: 'Parsing in progress (session: {id})',
    parserIdle: 'Parser is idle. Start it to download music from communities.',
    start: 'Start', stop: 'Stop', details: 'Details',
  },
  settings: {
    title: 'Configuration', subtitle: 'Telegram API settings and bot parameters',
    telegram: 'Telegram API', apiId: 'API ID', apiIdHint: 'Get it at my.telegram.org',
    apiHash: 'API Hash', phoneNumber: 'Phone number', downloadPath: 'Download path',
    downloadPathHint: 'Path where files will be saved on the host. Use the mounted volume path (e.g. /music).',
    saveSettings: 'Save settings',
    authorization: 'Telegram authorization', authorized: 'Account is authorized',
    notAuthorized: 'Authorization required',
    authHint: 'Save settings with your phone number, then click "Get code". Telegram will send a code to your app.',
    getCode: 'Get code', sendingTo: 'Sending code to', sendCode: 'Send code',
    codeFromTelegram: 'Code from Telegram', password2fa: '2FA password (if enabled)',
    password2faHint: 'Leave empty if not set', confirmCode: 'Confirm',
    reauthorize: 'Re-authorize', clearAuth: 'Reset authorization',
    clearAuthConfirm: 'Reset authorization? You will need to sign in again.',
    authCleared: 'Authorization reset', settingsSaved: 'Settings saved',
    proxyTitle: 'Proxy for Telegram',
    proxyHint: 'Use a proxy if Telegram API is blocked in your country. Settings take effect on the next connection.',
    proxyHost: 'Host', proxyPort: 'Port', authOptional: 'Authentication (optional)',
    proxyLogin: 'Login', proxyPassword: 'Password', proxyPasswordSaved: '(saved)',
    proxyPasswordHint: 'Leave empty to keep existing password',
    mtProtoSecret: 'MTProto Secret', mtProtoSecretHint: 'From the link t.me/proxy?server=...&secret=...',
    apiIdRequired: 'API ID is required', proxyHostRequired: 'Proxy host and port are required',
    languageTitle: 'Language', themeTitle: 'Theme', themeDark: 'Dark', themeLight: 'Light',
    appearance: 'Appearance', appearanceSubtitle: 'Language and theme preferences',
    proxyDisabledHint: 'Proxy is disabled. Enable it to connect via HTTP, SOCKS5, or MTProto.',
    saveHint: 'Saves Telegram credentials, download path, and proxy settings.',
    testConnection: 'Test connection',
    testConnectionChecking: 'Checking...',
    testConnectionOk: 'Connection successful',
    testConnectionFail: 'Connection failed',
  },
  communities: {
    title: 'Communities', subtitle: 'Telegram channels for music downloading',
    addFirst: 'Add first', noCommunities: 'No communities added',
    addCommunity: 'Add community', editCommunity: 'Edit community',
    name: 'Name', namePlaceholder: 'My music', channelUsername: 'Channel username',
    channelUsernamePlaceholder: '@channel_name or channel_name', channelUsernameHint: 'Works without @ too',
    customPath: 'Custom download path (optional)', customPathPlaceholder: '/music/rock',
    customPathHint: 'If empty — uses global path', isActive: 'Active', status: 'Status',
    path: 'Path', lastParsed: 'Last parsed', neverParsed: 'Never parsed', actions: 'Actions',
    enable: 'Enable', disable: 'Disable', deleteTitle: 'Delete community?',
    deleteWarning: 'This action cannot be undone. Parsing history will remain in reports.',
    saveError: 'Error saving', community: 'community', communities: 'communities',
  },
  parser: {
    title: 'Parser', subtitle: 'Manage music downloading from Telegram channels',
    control: 'Control', running: 'Running', stopped: 'Stopped',
    startParsing: 'Start parsing', stop: 'Stop', currentSession: 'Current session progress',
    found: 'Found', downloaded: 'Downloaded', errorsCount: 'Errors',
    noActiveSession: 'No active session', waitingData: 'Waiting for data...',
    options: 'Run options', changed: 'changed', includeHistory: 'Include history',
    includeHistoryHint: 'Continue downloading even if all recent tracks are already downloaded — traverse the full channel history',
    forceRedownload: 'Force redownload',
    forceRedownloadHint: 'Download even if the track is already in the database (ignore download history)',
    formatFilter: 'Format filter', allFormats: '🎵 All formats',
    includeOnly: '✅ Include selected only', excludeSelected: '🚫 Exclude selected',
    downloadFormats: 'Download only selected formats:', excludeFormats: 'Download everything except selected formats:',
    selectAtLeastOne: 'Select at least one format, otherwise nothing will be downloaded',
    dateRange: 'Date range',
    dateRangeHint: 'Leave empty — parser starts from the newest messages. Set a start date — reads up to it. Set both dates — limits the period.',
    dateFrom: 'Date from', dateTo: 'Date to', trackLimit: 'Track limit per run',
    trackLimitHint: '(0 = unlimited)', delay: 'Delay between downloads',
    sessionLog: 'Current session log', autoRefresh: 'Auto-refreshes every 2 sec.',
    waitingLogs: '> Waiting for logs...', startToSeeLogs: '> Start parsing to see logs',
    startError: 'Start error', stopError: 'Stop error',
  },
  reports: {
    title: 'Run History', subtitle: 'Detailed statistics and session logs',
    totalTracks: 'Total tracks', totalRuns: 'Total runs', successful: 'Successful', failed: 'Failed',
    sessionHistory: 'Sessions', allStatuses: 'All statuses',
    noSessions: 'No sessions. Start the parser.', started: 'Started', status: 'Status',
    found: 'Found', downloaded: 'Downloaded', errors: 'Errors', duration: 'Duration',
    downloadedTracks: 'Downloaded tracks', noTracksInSession: 'No tracks in this session',
    log: 'Log', sessions: 'sessions', moreTracksHidden: '... and {n} more tracks',
    prev: '← Back', next: 'Next →',
    statusCompleted: 'Completed', statusFailed: 'Failed', statusRunning: 'Running', statusCancelled: 'Cancelled',
  },
};

export default en;
