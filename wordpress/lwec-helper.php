<?php
/**
 * LWEC helper for limpopowildlifeecocollege.com (WordPress + Tutor LMS Pro).
 * Paste as ONE PHP snippet ("Run everywhere") in the code-snippets plugin, or upload as a plugin.
 *
 *  1. 💬 Help chat bubble on every public page (help/lwec-help-chat.js from the Learning Portal site).
 *  2. Records whether the website's emails go out (last sent / last failed), for the daily check.
 *  3. Private endpoints ONLY the LWEC Cloud Functions can call (Google-signed identity token of the
 *     lwec-field-logbook service account; no password is stored anywhere):
 *       health       email status, stuck sign-ups (email not confirmed), duplicate accounts
 *       reset        WordPress "Forgot password" email for one address
 *       account      does an account with this email exist / is it confirmed (yes/no only)
 *       verify-link  a signed one-time "Confirm my email" link (the Cloud Function emails it)
 *       free-courses READ-ONLY list of the free Tutor LMS courses: enrolled students, progress,
 *                    completion and certificates (for the portal tab "Free courses")
 *  4. WP Admin › Users: column "Email confirmed" and the link "Mark email verified".
 *  5. WP Admin › Tools › LWEC helper: status page.
 *  6. Country: a required "Country" list on the student sign-up form, and a small "Where are you
 *     from?" bar for signed-in students who have not given it yet (saved as user meta lwec_country).
 * Nothing is ever deleted.
 */
if (!defined('ABSPATH')) { return; }
if (defined('LWEC_HELPER')) { return; }
define('LWEC_HELPER', '1.3');

const LWEC_AUD = 'https://limpopowildlifeecocollege.com';
const LWEC_CALLERS = array('67985548748-compute@developer.gserviceaccount.com', 'lwec-field-logbook@appspot.gserviceaccount.com');
const LWEC_CHAT_JS = 'https://lwec123.github.io/wildlife-sighting-system/help/lwec-help-chat.js';

/* ---------- 1. chat bubble ---------- */
add_action('wp_footer', function () {
	echo '<script src="' . esc_url(LWEC_CHAT_JS) . '" defer></script>' . "\n";
}, 99);

/* ---------- 2. did the website's emails go out? ---------- */
add_action('wp_mail_succeeded', function () { update_option('lwec_mail_last_ok', time(), false); });
add_action('wp_mail_failed', function ($err) {
	update_option('lwec_mail_last_fail', time(), false);
	update_option('lwec_mail_last_error', is_wp_error($err) ? substr(wp_strip_all_tags($err->get_error_message()), 0, 200) : 'unknown', false);
});
function lwec_mail_result($ok, $error = '') {
	if ($ok) { update_option('lwec_mail_last_ok', time(), false); }
	else { update_option('lwec_mail_last_fail', time(), false); update_option('lwec_mail_last_error', substr($error, 0, 200), false); }
}

/* ---------- Tutor LMS Pro email verification ----------
 * Seen on this site (28 Nov 2026): Tutor Pro keeps user meta tutor_require_email_verification =
 * "required" until the student clicks the link, then "verified" (and deletes
 * tutor_email_verification_token). Staff accounts don't have it. */
const LWEC_VERIFY_KEY = 'tutor_require_email_verification';
const LWEC_VERIFY_TOKEN = 'tutor_email_verification_token';
/** true = confirmed (or never needed), false = still waiting for the email link */
function lwec_is_verified($uid) {
	return get_user_meta($uid, LWEC_VERIFY_KEY, true) !== 'required';
}
function lwec_verify_supported() { return true; }
function lwec_mark_verified($uid) {
	update_user_meta($uid, LWEC_VERIFY_KEY, 'verified');
	delete_user_meta($uid, LWEC_VERIFY_TOKEN);
	update_user_meta($uid, 'lwec_email_confirmed', time());
	do_action('lwec_email_marked_verified', $uid);
	return lwec_is_verified($uid);
}

/* ---------- signed "Confirm my email" links (3 days) ---------- */
function lwec_sig($uid, $exp) { return substr(hash_hmac('sha256', 'lwec-verify|' . $uid . '|' . $exp, wp_salt('auth')), 0, 32); }
function lwec_verify_link($uid) { $exp = time() + 3 * DAY_IN_SECONDS; return add_query_arg('lwec_verify', $uid . '.' . $exp . '.' . lwec_sig($uid, $exp), home_url('/')); }
add_action('init', function () {
	if (empty($_GET['lwec_verify'])) { return; }
	$p = explode('.', sanitize_text_field(wp_unslash($_GET['lwec_verify'])));
	$ok = count($p) === 3 && ctype_digit($p[0]) && ctype_digit($p[1]) && (int) $p[1] >= time() && hash_equals(lwec_sig((int) $p[0], (int) $p[1]), $p[2]) && get_userdata((int) $p[0]);
	if ($ok) { $ok = lwec_is_verified((int) $p[0]) === true || lwec_mark_verified((int) $p[0]); }
	wp_die($ok ? '<h2>✅ Your email is confirmed.</h2><p>You can sign in now.</p><p><a href="' . esc_url(home_url('/')) . '">Go to the website</a></p>'
		: '<h2>This link does not work any more.</h2><p>Ask the 💬 Help chat on the website for a new one, or email the LWEC office.</p>', 'LWEC', array('response' => 200));
});

/* ---------- 3. private endpoints for the LWEC Cloud Functions ---------- */
function lwec_b64($s) { return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4)); }
function lwec_google_certs() {
	$c = get_transient('lwec_google_certs');
	if (is_array($c)) { return $c; }
	$r = wp_remote_get('https://www.googleapis.com/oauth2/v1/certs', array('timeout' => 10));
	$c = json_decode(wp_remote_retrieve_body($r), true);
	if (!is_array($c) || !$c) { return array(); }
	set_transient('lwec_google_certs', $c, HOUR_IN_SECONDS);
	return $c;
}
/** Returns '' when the token is a valid identity token of an LWEC Cloud Function, else the reason. */
function lwec_check_token($jwt, $certs = null, $now = null) {
	$p = explode('.', (string) $jwt);
	if (count($p) !== 3) { return 'no token'; }
	$h = json_decode(lwec_b64($p[0]), true); $c = json_decode(lwec_b64($p[1]), true);
	if (!is_array($h) || !is_array($c) || ($h['alg'] ?? '') !== 'RS256') { return 'bad token'; }
	$certs = $certs === null ? lwec_google_certs() : $certs;
	$cert = $certs[$h['kid'] ?? ''] ?? null;
	if (!$cert || openssl_verify($p[0] . '.' . $p[1], lwec_b64($p[2]), $cert, OPENSSL_ALGO_SHA256) !== 1) { return 'bad signature'; }
	$now = $now === null ? time() : $now;
	if (!in_array($c['iss'] ?? '', array('https://accounts.google.com', 'accounts.google.com'), true)) { return 'bad issuer'; }
	if (($c['aud'] ?? '') !== LWEC_AUD) { return 'bad audience'; }
	if ((int) ($c['exp'] ?? 0) < $now - 60 || (int) ($c['iat'] ?? 0) > $now + 300) { return 'expired'; }
	if (empty($c['email_verified']) || !in_array($c['email'] ?? '', LWEC_CALLERS, true)) { return 'not an LWEC caller'; }
	return '';
}
function lwec_auth(WP_REST_Request $req) {
	$t = $req->get_header('x_lwec_token');
	if (!$t && preg_match('/^Bearer\s+(\S+)$/', (string) $req->get_header('authorization'), $m)) { $t = $m[1]; }
	$why = lwec_check_token($t);
	return $why === '' ? true : new WP_Error('lwec_forbidden', 'Forbidden: ' . $why, array('status' => 403));
}
function lwec_user_by_email($email) {
	$email = sanitize_email($email);
	if (!$email || !is_email($email)) { return array(); }
	return get_users(array('search' => $email, 'search_columns' => array('user_email'), 'number' => 10, 'orderby' => 'ID', 'order' => 'DESC'));
}

/* ---------- 6. Country of each student ----------
 * Saved as user meta lwec_country (ISO code) + lwec_country_at. Asked on the Tutor sign-up form
 * (required) and, once, from students who signed up before the form had it. */
const LWEC_COUNTRIES = array('AF' => 'Afghanistan', 'AL' => 'Albania', 'DZ' => 'Algeria', 'AS' => 'American Samoa', 'AD' => 'Andorra', 'AO' => 'Angola', 'AI' => 'Anguilla', 'AQ' => 'Antarctica', 'AG' => 'Antigua and Barbuda', 'AR' => 'Argentina', 'AM' => 'Armenia', 'AW' => 'Aruba', 'AU' => 'Australia', 'AT' => 'Austria', 'AZ' => 'Azerbaijan', 'BS' => 'Bahamas', 'BH' => 'Bahrain', 'BD' => 'Bangladesh', 'BB' => 'Barbados', 'BY' => 'Belarus', 'BE' => 'Belgium', 'BZ' => 'Belize', 'BJ' => 'Benin', 'BM' => 'Bermuda', 'BT' => 'Bhutan', 'BO' => 'Bolivia', 'BQ' => 'Bonaire, Sint Eustatius and Saba', 'BA' => 'Bosnia and Herzegovina', 'BW' => 'Botswana', 'BV' => 'Bouvet Island', 'BR' => 'Brazil', 'IO' => 'British Indian Ocean Territory', 'BN' => 'Brunei Darussalam', 'BG' => 'Bulgaria', 'BF' => 'Burkina Faso', 'BI' => 'Burundi', 'CV' => 'Cabo Verde', 'KH' => 'Cambodia', 'CM' => 'Cameroon', 'CA' => 'Canada', 'KY' => 'Cayman Islands', 'CF' => 'Central African Republic', 'TD' => 'Chad', 'CL' => 'Chile', 'CN' => 'China', 'CX' => 'Christmas Island', 'CC' => 'Cocos (Keeling) Islands', 'CO' => 'Colombia', 'KM' => 'Comoros', 'CG' => 'Congo', 'CD' => 'Congo, The Democratic Republic of the', 'CK' => 'Cook Islands', 'CR' => 'Costa Rica', 'HR' => 'Croatia', 'CU' => 'Cuba', 'CW' => 'Curaçao', 'CY' => 'Cyprus', 'CZ' => 'Czechia', 'CI' => 'Côte d\'Ivoire', 'DK' => 'Denmark', 'DJ' => 'Djibouti', 'DM' => 'Dominica', 'DO' => 'Dominican Republic', 'EC' => 'Ecuador', 'EG' => 'Egypt', 'SV' => 'El Salvador', 'GQ' => 'Equatorial Guinea', 'ER' => 'Eritrea', 'EE' => 'Estonia', 'SZ' => 'Eswatini', 'ET' => 'Ethiopia', 'FK' => 'Falkland Islands (Malvinas)', 'FO' => 'Faroe Islands', 'FJ' => 'Fiji', 'FI' => 'Finland', 'FR' => 'France', 'GF' => 'French Guiana', 'PF' => 'French Polynesia', 'TF' => 'French Southern Territories', 'GA' => 'Gabon', 'GM' => 'Gambia', 'GE' => 'Georgia', 'DE' => 'Germany', 'GH' => 'Ghana', 'GI' => 'Gibraltar', 'GR' => 'Greece', 'GL' => 'Greenland', 'GD' => 'Grenada', 'GP' => 'Guadeloupe', 'GU' => 'Guam', 'GT' => 'Guatemala', 'GG' => 'Guernsey', 'GN' => 'Guinea', 'GW' => 'Guinea-Bissau', 'GY' => 'Guyana', 'HT' => 'Haiti', 'HM' => 'Heard Island and McDonald Islands', 'VA' => 'Holy See (Vatican City State)', 'HN' => 'Honduras', 'HK' => 'Hong Kong', 'HU' => 'Hungary', 'IS' => 'Iceland', 'IN' => 'India', 'ID' => 'Indonesia', 'IR' => 'Iran', 'IQ' => 'Iraq', 'IE' => 'Ireland', 'IM' => 'Isle of Man', 'IL' => 'Israel', 'IT' => 'Italy', 'JM' => 'Jamaica', 'JP' => 'Japan', 'JE' => 'Jersey', 'JO' => 'Jordan', 'KZ' => 'Kazakhstan', 'KE' => 'Kenya', 'KI' => 'Kiribati', 'KW' => 'Kuwait', 'KG' => 'Kyrgyzstan', 'LA' => 'Laos', 'LV' => 'Latvia', 'LB' => 'Lebanon', 'LS' => 'Lesotho', 'LR' => 'Liberia', 'LY' => 'Libya', 'LI' => 'Liechtenstein', 'LT' => 'Lithuania', 'LU' => 'Luxembourg', 'MO' => 'Macao', 'MG' => 'Madagascar', 'MW' => 'Malawi', 'MY' => 'Malaysia', 'MV' => 'Maldives', 'ML' => 'Mali', 'MT' => 'Malta', 'MH' => 'Marshall Islands', 'MQ' => 'Martinique', 'MR' => 'Mauritania', 'MU' => 'Mauritius', 'YT' => 'Mayotte', 'MX' => 'Mexico', 'FM' => 'Micronesia, Federated States of', 'MD' => 'Moldova', 'MC' => 'Monaco', 'MN' => 'Mongolia', 'ME' => 'Montenegro', 'MS' => 'Montserrat', 'MA' => 'Morocco', 'MZ' => 'Mozambique', 'MM' => 'Myanmar', 'NA' => 'Namibia', 'NR' => 'Nauru', 'NP' => 'Nepal', 'NL' => 'Netherlands', 'NC' => 'New Caledonia', 'NZ' => 'New Zealand', 'NI' => 'Nicaragua', 'NE' => 'Niger', 'NG' => 'Nigeria', 'NU' => 'Niue', 'NF' => 'Norfolk Island', 'KP' => 'North Korea', 'MK' => 'North Macedonia', 'MP' => 'Northern Mariana Islands', 'NO' => 'Norway', 'OM' => 'Oman', 'PK' => 'Pakistan', 'PW' => 'Palau', 'PS' => 'Palestine, State of', 'PA' => 'Panama', 'PG' => 'Papua New Guinea', 'PY' => 'Paraguay', 'PE' => 'Peru', 'PH' => 'Philippines', 'PN' => 'Pitcairn', 'PL' => 'Poland', 'PT' => 'Portugal', 'PR' => 'Puerto Rico', 'QA' => 'Qatar', 'RO' => 'Romania', 'RU' => 'Russian Federation', 'RW' => 'Rwanda', 'RE' => 'Réunion', 'BL' => 'Saint Barthélemy', 'SH' => 'Saint Helena, Ascension and Tristan da Cunha', 'KN' => 'Saint Kitts and Nevis', 'LC' => 'Saint Lucia', 'MF' => 'Saint Martin (French part)', 'PM' => 'Saint Pierre and Miquelon', 'VC' => 'Saint Vincent and the Grenadines', 'WS' => 'Samoa', 'SM' => 'San Marino', 'ST' => 'Sao Tome and Principe', 'SA' => 'Saudi Arabia', 'SN' => 'Senegal', 'RS' => 'Serbia', 'SC' => 'Seychelles', 'SL' => 'Sierra Leone', 'SG' => 'Singapore', 'SX' => 'Sint Maarten (Dutch part)', 'SK' => 'Slovakia', 'SI' => 'Slovenia', 'SB' => 'Solomon Islands', 'SO' => 'Somalia', 'ZA' => 'South Africa', 'GS' => 'South Georgia and the South Sandwich Islands', 'KR' => 'South Korea', 'SS' => 'South Sudan', 'ES' => 'Spain', 'LK' => 'Sri Lanka', 'SD' => 'Sudan', 'SR' => 'Suriname', 'SJ' => 'Svalbard and Jan Mayen', 'SE' => 'Sweden', 'CH' => 'Switzerland', 'SY' => 'Syria', 'TW' => 'Taiwan', 'TJ' => 'Tajikistan', 'TZ' => 'Tanzania', 'TH' => 'Thailand', 'TL' => 'Timor-Leste', 'TG' => 'Togo', 'TK' => 'Tokelau', 'TO' => 'Tonga', 'TT' => 'Trinidad and Tobago', 'TN' => 'Tunisia', 'TM' => 'Turkmenistan', 'TC' => 'Turks and Caicos Islands', 'TV' => 'Tuvalu', 'TR' => 'Türkiye', 'UG' => 'Uganda', 'UA' => 'Ukraine', 'AE' => 'United Arab Emirates', 'GB' => 'United Kingdom', 'US' => 'United States', 'UM' => 'United States Minor Outlying Islands', 'UY' => 'Uruguay', 'UZ' => 'Uzbekistan', 'VU' => 'Vanuatu', 'VE' => 'Venezuela', 'VN' => 'Vietnam', 'VG' => 'Virgin Islands, British', 'VI' => 'Virgin Islands, U.S.', 'WF' => 'Wallis and Futuna', 'EH' => 'Western Sahara', 'YE' => 'Yemen', 'ZM' => 'Zambia', 'ZW' => 'Zimbabwe', 'AX' => 'Åland Islands');
const LWEC_DIAL = array('27' => 'ZA', '264' => 'NA', '267' => 'BW', '263' => 'ZW', '258' => 'MZ', '260' => 'ZM', '266' => 'LS', '268' => 'SZ', '254' => 'KE', '255' => 'TZ', '256' => 'UG',
	'44' => 'GB', '353' => 'IE', '49' => 'DE', '31' => 'NL', '32' => 'BE', '33' => 'FR', '41' => 'CH', '43' => 'AT', '34' => 'ES', '351' => 'PT', '39' => 'IT', '45' => 'DK', '46' => 'SE', '47' => 'NO', '358' => 'FI', '48' => 'PL',
	'1' => 'US', '61' => 'AU', '64' => 'NZ', '91' => 'IN', '86' => 'CN', '81' => 'JP', '971' => 'AE', '55' => 'BR');
/** array(code, source): source form = the student chose it, phone = from the phone number, email = ESTIMATE from the email address ending */
function lwec_country_of($uid, $email, $phone) {
	$c = strtoupper((string) get_user_meta($uid, 'lwec_country', true));
	if ($c && isset(LWEC_COUNTRIES[$c])) { return array($c, 'form'); }
	$p = preg_replace('/[^0-9+]/', '', (string) $phone);
	if ($p !== '' && ($p[0] === '+' || substr($p, 0, 2) === '00')) {
		$p = ltrim($p, '+'); if (substr($p, 0, 2) === '00') { $p = substr($p, 2); }
		foreach (array(3, 2, 1) as $n) { $k = substr($p, 0, $n); if (isset(LWEC_DIAL[$k])) { return array(LWEC_DIAL[$k], 'phone'); } }
	}
	if (preg_match('/\.([a-z]{2})$/i', (string) $email, $m)) {
		$t = strtoupper($m[1]); if ($t === 'UK') { $t = 'GB'; }
		if (isset(LWEC_COUNTRIES[$t])) { return array($t, 'email'); }
	}
	return array('', '');
}
function lwec_country_select($name, $selected, $required) {
	$h = '<select class="tutor-form-control tutor-input" name="' . esc_attr($name) . '" id="' . esc_attr($name) . '"' . ($required ? ' required' : '') . ' autocomplete="country">';
	$h .= '<option value="">Choose your country…</option><option value="ZA"' . selected($selected, 'ZA', false) . '>South Africa</option><option disabled>──────────</option>';
	foreach (LWEC_COUNTRIES as $code => $label) { $h .= '<option value="' . esc_attr($code) . '"' . selected($selected, $code, false) . '>' . esc_html($label) . '</option>'; }
	return $h . '</select>';
}
function lwec_post_country() {
	$c = isset($_POST['lwec_country']) ? strtoupper(sanitize_text_field(wp_unslash($_POST['lwec_country']))) : '';
	return isset(LWEC_COUNTRIES[$c]) ? $c : '';
}
// Sign-up form: required Country list (Tutor LMS student registration).
add_action('tutor_student_reg_form_middle', function () {
	$old = isset($_POST['lwec_country']) ? strtoupper(sanitize_text_field(wp_unslash($_POST['lwec_country']))) : '';
	echo '<div class="tutor-input-field" style="width:100%;margin-bottom:12px;"><label for="lwec_country" class="tutor-label tutor-label-required">Country you live in</label><div class="tutor-input-wrapper">'
		. lwec_country_select('lwec_country', $old, true) . '</div></div>';
});
add_filter('tutor_student_registration_required_fields', function ($f) {
	if (is_array($f)) { $f['lwec_country'] = 'Please choose the country you live in.'; }
	return $f;
});
add_action('tutor_after_student_signup', function ($uid) {
	$c = lwec_post_country();
	if ($c) { update_user_meta($uid, 'lwec_country', $c); update_user_meta($uid, 'lwec_country_at', time()); }
});
// Students who signed up earlier: a small bar on the website until they choose (or close it).
add_action('wp_footer', function () {
	if (!is_user_logged_in() || is_admin() || current_user_can('edit_posts')) { return; }
	$uid = get_current_user_id();
	if (get_user_meta($uid, 'lwec_country', true) || get_user_meta($uid, 'lwec_country_skip', true)) { return; }
	$act = esc_url(admin_url('admin-post.php'));
	echo '<form method="post" action="' . $act . '" id="lwec-country-bar" style="position:fixed;left:12px;bottom:12px;z-index:9999;max-width:min(560px,calc(100vw - 24px));background:#1f4d2b;color:#fff;padding:12px 14px;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:14px/1.4 sans-serif;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">'
		. '<input type="hidden" name="action" value="lwec_country"><input type="hidden" name="back" value="' . esc_attr(esc_url_raw(home_url(add_query_arg(array())))) . '">' . wp_nonce_field('lwec_country', '_lwec', false, false)
		. '<b style="flex-basis:100%;">🌍 Which country do you live in?</b><span style="flex-basis:100%;font-size:12px;opacity:.9;">It helps the college plan courses for students like you.</span>'
		. '<span style="flex:1;min-width:180px;color:#000;">' . lwec_country_select('lwec_country', '', true) . '</span>'
		. '<button type="submit" style="background:#e8c547;color:#1f2b1f;border:0;border-radius:6px;padding:8px 14px;font-weight:700;cursor:pointer;">Save</button>'
		. '<button type="submit" name="skip" value="1" formnovalidate style="background:transparent;color:#fff;border:1px solid #fff;border-radius:6px;padding:7px 10px;cursor:pointer;">Not now</button></form>';
}, 50);
add_action('admin_post_lwec_country', function () {
	check_admin_referer('lwec_country', '_lwec');
	$uid = get_current_user_id();
	if ($uid) {
		if (!empty($_POST['skip'])) { update_user_meta($uid, 'lwec_country_skip', time()); }
		elseif ($c = lwec_post_country()) { update_user_meta($uid, 'lwec_country', $c); update_user_meta($uid, 'lwec_country_at', time()); }
	}
	$back = isset($_POST['back']) ? esc_url_raw(wp_unslash($_POST['back'])) : home_url('/');
	wp_safe_redirect(wp_validate_redirect($back, home_url('/')));
	exit;
});
// WP Admin › Users: Country column.
add_filter('manage_users_columns', function ($c) { $c['lwec_country'] = 'Country'; return $c; });
add_filter('manage_users_custom_column', function ($out, $col, $uid) {
	if ($col !== 'lwec_country') { return $out; }
	$c = (string) get_user_meta($uid, 'lwec_country', true);
	return $c && isset(LWEC_COUNTRIES[$c]) ? esc_html(LWEC_COUNTRIES[$c]) : '—';
}, 10, 3);

/* ---------- free Tutor LMS courses: students, progress, certificates (read only) ----------
 * Tutor LMS keeps an enrolment as a post of type tutor_enrolled (post_parent = course,
 * post_author = student, post_date = enrolled) and a finished course as a comment of type
 * course_completed (comment_content = the certificate hash, comment_date = completed). */
function lwec_cert_base() {
	$page = function_exists('tutor_utils') ? (int) tutor_utils()->get_option('tutor_certificate_page') : 0;
	$url = $page ? get_permalink($page) : '';
	return $url ? $url : home_url('/tutor-certificate/');
}
function lwec_free_courses() {
	global $wpdb;
	$courses = get_posts(array('post_type' => 'courses', 'post_status' => array('publish', 'draft', 'private', 'pending', 'future'), 'numberposts' => 100, 'orderby' => 'ID', 'order' => 'ASC'));
	$base = lwec_cert_base();
	$out = array();
	foreach ($courses as $c) {
		$tpl = (string) get_post_meta($c->ID, 'tutor_course_certificate_template', true);
		$hasCert = !in_array($tpl, array('none', 'off'), true);
		$done = array();
		foreach ((array) $wpdb->get_results($wpdb->prepare("SELECT user_id, comment_date_gmt, comment_content FROM {$wpdb->comments} WHERE comment_post_ID = %d AND comment_type = 'course_completed' AND comment_agent = 'TutorLMSPlugin'", $c->ID), ARRAY_A) as $r) {
			$done[(int) $r['user_id']] = $r;
		}
		if (!$done) {   // older Tutor versions do not set comment_agent
			foreach ((array) $wpdb->get_results($wpdb->prepare("SELECT user_id, comment_date_gmt, comment_content FROM {$wpdb->comments} WHERE comment_post_ID = %d AND comment_type = 'course_completed'", $c->ID), ARRAY_A) as $r) {
				$done[(int) $r['user_id']] = $r;
			}
		}
		// Lessons, quizzes and assignments of this course (topics are children of the course).
		$items = $wpdb->get_col($wpdb->prepare("SELECT i.ID FROM {$wpdb->posts} i JOIN {$wpdb->posts} t ON i.post_parent = t.ID WHERE t.post_parent = %d AND t.post_type = 'topics'", $c->ID));
		$keys = array_map(function ($id) { return '_tutor_completed_lesson_id_' . (int) $id; }, (array) $items);
		$qa = $wpdb->prefix . 'tutor_quiz_attempts';
		$hasQa = $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $qa)) === $qa;
		$students = array();
		foreach (get_posts(array('post_type' => 'tutor_enrolled', 'post_parent' => $c->ID, 'post_status' => 'any', 'numberposts' => 2000, 'orderby' => 'date', 'order' => 'ASC')) as $e) {
			$uid = (int) $e->post_author;
			$u = get_userdata($uid);
			$pct = function_exists('tutor_utils') ? (int) tutor_utils()->get_course_completed_percent($c->ID, $uid) : null;
			$d = isset($done[$uid]) ? $done[$uid] : null;
			$hash = $d ? (string) $d['comment_content'] : '';
			$last = 0;
			if ($keys) {
				$in = implode(',', array_fill(0, count($keys), '%s'));
				$last = (int) $wpdb->get_var($wpdb->prepare("SELECT MAX(CAST(meta_value AS UNSIGNED)) FROM {$wpdb->usermeta} WHERE user_id = %d AND meta_key IN ($in)", array_merge(array($uid), $keys)));
			}
			if ($hasQa) {
				$q = $wpdb->get_var($wpdb->prepare("SELECT MAX(attempt_ended_at) FROM $qa WHERE user_id = %d AND course_id = %d", $uid, $c->ID));
				if ($q) { $last = max($last, (int) strtotime($q . ' UTC')); }
			}
			$phone = $u ? (string) get_user_meta($uid, 'phone_number', true) : '';
			list($cc, $csrc) = $u ? lwec_country_of($uid, $u->user_email, $phone) : array('', '');
			$students[] = array(
				'wpId' => $uid,
				'name' => $u ? (trim($u->first_name . ' ' . $u->last_name) ?: $u->display_name) : '(account deleted)',
				'email' => $u ? $u->user_email : '',
				'phone' => $phone,
				'country' => $cc, 'countryName' => $cc ? LWEC_COUNTRIES[$cc] : '', 'countrySource' => $csrc,
				'lastActive' => $last ? $last : ($d ? strtotime($d['comment_date_gmt'] . ' UTC') : 0),
				'enrolled' => strtotime($e->post_date_gmt . ' UTC'),
				'status' => $e->post_status === 'completed' ? 'approved' : $e->post_status,
				'progress' => $pct,
				'completed' => $d ? strtotime($d['comment_date_gmt'] . ' UTC') : 0,
				'certificate' => ($d && $hasCert && $hash) ? array('id' => $hash, 'url' => add_query_arg('cert_hash', $hash, $base)) : null,
				'emailConfirmed' => $u ? lwec_is_verified($uid) : null,
			);
		}
		$out[] = array('id' => $c->ID, 'title' => html_entity_decode(get_the_title($c), ENT_QUOTES), 'status' => $c->post_status, 'link' => get_permalink($c),
			'certificate' => $hasCert, 'students' => $students);
	}
	return array('ok' => true, 'helper' => LWEC_HELPER, 'at' => time(), 'courses' => $out);
}

add_action('rest_api_init', function () {
	$reg = function ($route, $cb) { register_rest_route('lwec/v1', '/' . $route, array('methods' => 'POST', 'callback' => $cb, 'permission_callback' => 'lwec_auth')); };

	// Read only. Also open to a signed-in website administrator (to check it from WP Admin).
	register_rest_route('lwec/v1', '/free-courses', array('methods' => 'POST', 'callback' => 'lwec_free_courses',
		'permission_callback' => function (WP_REST_Request $req) { return current_user_can('manage_options') ? true : lwec_auth($req); }));

	$reg('health', function () {
		$test = null;
		if ((int) get_option('lwec_mail_last_ok', 0) < time() - 20 * HOUR_IN_SECONDS) {
			// Nothing sent for 20 hours: send one small test email to the site's admin address.
			$err = '';
			$catch = function ($e) use (&$err) { $err = is_wp_error($e) ? $e->get_error_message() : 'failed'; };
			add_action('wp_mail_failed', $catch);
			$sent = wp_mail(get_option('admin_email'), 'LWEC website email check (OK, you can delete this)', "The college website can send email.\nThis is the daily automatic check. You can delete this email.");
			remove_action('wp_mail_failed', $catch);
			lwec_mail_result($sent, wp_strip_all_tags($err));
			$test = array('sent' => (bool) $sent, 'error' => substr(wp_strip_all_tags($err), 0, 200));
		}
		$unverified = array();
		foreach (get_users(array('date_query' => array(array('after' => '60 days ago', 'inclusive' => true)), 'orderby' => 'registered', 'order' => 'DESC', 'number' => 200)) as $u) {
			if (lwec_is_verified($u->ID) === false && !array_filter(lwec_user_by_email($u->user_email), function ($x) { return lwec_is_verified($x->ID); })) {
				$unverified[] = array('id' => $u->ID, 'name' => $u->display_name, 'email' => $u->user_email, 'registered' => strtotime($u->user_registered . ' UTC'),
					'fix_url' => admin_url('users.php?s=' . rawurlencode($u->user_email)));
			}
		}
		global $wpdb;
		$dups = $wpdb->get_results("SELECT LOWER(user_email) AS email, COUNT(*) AS n FROM {$wpdb->users} GROUP BY LOWER(user_email) HAVING n > 1 ORDER BY n DESC LIMIT 20", ARRAY_A);
		return array('ok' => true, 'helper' => LWEC_HELPER, 'wp' => get_bloginfo('version'),
			'mail' => array('last_ok' => (int) get_option('lwec_mail_last_ok', 0), 'last_fail' => (int) get_option('lwec_mail_last_fail', 0), 'last_error' => (string) get_option('lwec_mail_last_error', ''), 'test' => $test),
			'unverified' => $unverified, 'duplicates' => array_map(function ($d) { return array('email' => $d['email'], 'count' => (int) $d['n']); }, (array) $dups),
			'verify_supported' => lwec_verify_supported());
	});

	$reg('reset', function (WP_REST_Request $req) {
		$users = lwec_user_by_email($req->get_param('email'));
		if (!$users) { return array('status' => 'ok'); }   // same answer when there is no account
		$r = retrieve_password($users[0]->user_login);
		if (is_wp_error($r)) {
			lwec_mail_result(false, $r->get_error_message());
			return array('status' => $r->get_error_code() === 'retrieve_password_email_failure' ? 'mail_failed' : 'error');
		}
		lwec_mail_result(true);
		return array('status' => 'ok');
	});

	$reg('account', function (WP_REST_Request $req) {
		$users = lwec_user_by_email($req->get_param('email'));
		if (!$users) { return array('found' => false); }
		$v = array_map(function ($u) { return lwec_is_verified($u->ID); }, $users);
		return array('found' => true, 'count' => count($users), 'verified' => in_array(true, $v, true) ? true : (in_array(false, $v, true) ? false : null));
	});

	$reg('verify-link', function (WP_REST_Request $req) {
		$users = lwec_user_by_email($req->get_param('email'));
		if (!$users) { return array('status' => 'not_found'); }
		foreach ($users as $u) { if (lwec_is_verified($u->ID) === true) { return array('status' => 'verified'); } }
		if (!lwec_verify_supported()) { return array('status' => 'not_supported'); }
		$u = $users[0];
		return array('status' => 'ok', 'link' => lwec_verify_link($u->ID), 'name' => $u->first_name ? $u->first_name : $u->display_name);
	});
});

/* ---------- 4. WP Admin › Users ---------- */
add_filter('manage_users_columns', function ($c) { $c['lwec_conf'] = 'Email confirmed'; return $c; });
add_filter('manage_users_custom_column', function ($out, $col, $uid) {
	if ($col !== 'lwec_conf') { return $out; }
	return lwec_is_verified($uid) === false ? '<span style="color:#b32d2e">❌ Not yet</span>' : '✅ Yes';
}, 10, 3);
add_filter('user_row_actions', function ($a, $u) {
	if (current_user_can('edit_users') && lwec_verify_supported() && lwec_is_verified($u->ID) === false) {
		$a['lwec_verify'] = '<a href="' . esc_url(wp_nonce_url(admin_url('users.php?lwec_mark=' . $u->ID), 'lwec_mark_' . $u->ID)) . '">Mark email verified</a>';
	}
	return $a;
}, 10, 2);
add_action('admin_init', function () {
	if (empty($_GET['lwec_mark']) || !current_user_can('edit_users')) { return; }
	$uid = (int) $_GET['lwec_mark'];
	check_admin_referer('lwec_mark_' . $uid);
	$ok = lwec_mark_verified($uid);
	wp_safe_redirect(add_query_arg('lwec_marked', $ok ? 1 : 0, admin_url('users.php')));
	exit;
});
add_action('admin_notices', function () {
	if (isset($_GET['lwec_marked'])) {
		echo $_GET['lwec_marked'] ? '<div class="notice notice-success"><p>✅ Email marked as verified. The student can sign in now.</p></div>'
			: '<div class="notice notice-error"><p>That did not work. Tell Claude in the project chat.</p></div>';
	}
});

/* ---------- 5. WP Admin › Tools › LWEC helper ---------- */
add_action('admin_menu', function () {
	add_management_page('LWEC helper', 'LWEC helper', 'manage_options', 'lwec-helper', function () {
		$t = function ($x) { return $x ? esc_html(wp_date('j M Y H:i', $x)) : 'never'; };
		echo '<div class="wrap"><h1>LWEC helper ' . esc_html(LWEC_HELPER) . '</h1>';
		echo '<p>Last website email sent: <b>' . $t((int) get_option('lwec_mail_last_ok', 0)) . '</b> · last failed: <b>' . $t((int) get_option('lwec_mail_last_fail', 0)) . '</b> ' . esc_html((string) get_option('lwec_mail_last_error', '')) . '</p>';
		echo '<p>Email confirmation: Tutor LMS Pro setting <code>' . esc_html(LWEC_VERIFY_KEY) . '</code> (required = waiting, verified = done).</p>';
		echo '<h2>Newest 12 accounts: settings that look like email confirmation</h2><table class="widefat striped"><tr><th>ID</th><th>Signed up</th><th>Email</th><th>Settings (name = value)</th></tr>';
		foreach (get_users(array('orderby' => 'registered', 'order' => 'DESC', 'number' => 12)) as $u) {
			$keys = array();
			foreach ((array) get_user_meta($u->ID) as $k => $v) {
				if (!preg_match('/verif|token|confirm|activat|_tutor/i', $k)) { continue; }
				$val = is_array($v) ? (string) reset($v) : (string) $v;
				$show = strlen($val) > 12 ? substr($val, 0, 4) . '… (' . strlen($val) . ' characters)' : $val;
				$keys[] = esc_html($k) . ' = <code>' . esc_html($show) . '</code>';
			}
			echo '<tr><td>' . (int) $u->ID . '</td><td>' . esc_html($u->user_registered) . '</td><td>' . esc_html($u->user_email) . '</td><td>' . implode('<br>', $keys) . '</td></tr>';
		}
		echo '</table></div>';
	});
});
