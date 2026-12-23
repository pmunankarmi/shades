<?php
defined('ABSPATH') || exit;

/** GitHub releases integrated with the native WordPress theme update screens. */
final class Shades_Theme_GitHub_Updates {
    const SLUG = 'shades-v66';
    const REPOSITORY = 'https://github.com/pmunankarmi/shades';
    const API = 'https://api.github.com/repos/pmunankarmi/shades/releases/latest';
    const CACHE = 'shades_theme_github_release_v1';
    const CHECKED = 'shades_theme_github_checked_v1';

    public static function boot() {
        add_filter('update_themes_github.com', array(__CLASS__, 'update'), 10, 4);
        add_filter('upgrader_pre_download', array(__CLASS__, 'download'), 10, 4);
        add_action('admin_init', array(__CLASS__, 'refresh'));
        add_action('upgrader_process_complete', array(__CLASS__, 'clear'), 10, 2);
    }

    public static function release() {
        $cached = get_site_transient(self::CACHE);
        if (is_array($cached)) { return $cached; }
        $response = wp_safe_remote_get(self::API, array(
            'timeout'=>10, 'redirection'=>0, 'limit_response_size'=>262144,
            'headers'=>array('Accept'=>'application/vnd.github+json', 'X-GitHub-Api-Version'=>'2022-11-28'),
            'user-agent'=>'ShadesWordPressThemeUpdater',
        ));
        $release = array();
        if (!is_wp_error($response) && wp_remote_retrieve_response_code($response) === 200) {
            $body = json_decode(wp_remote_retrieve_body($response), true);
            if (is_array($body) && empty($body['draft']) && empty($body['prerelease'])
                && preg_match('/^v?(\d+\.\d+\.\d+)$/', $body['tag_name'] ?? '', $match)) {
                $package = self::REPOSITORY . '/releases/download/' . $body['tag_name'] . '/shades-v66.zip';
                foreach (($body['assets'] ?? array()) as $asset) {
                    if (($asset['name'] ?? '') === 'shades-v66.zip'
                        && ($asset['browser_download_url'] ?? '') === $package
                        && preg_match('/^sha256:([a-f0-9]{64})$/', $asset['digest'] ?? '', $digest)) {
                        $release = array('version'=>$match[1], 'package'=>$package, 'sha256'=>$digest[1]);
                        break;
                    }
                }
            }
        }
        set_site_transient(self::CACHE, $release, $release ? 15 * MINUTE_IN_SECONDS : 5 * MINUTE_IN_SECONDS);
        return $release;
    }

    public static function update($update, $data, $stylesheet, $locales) {
        if ($stylesheet !== self::SLUG || rtrim($data['UpdateURI'] ?? '', '/') !== self::REPOSITORY) { return $update; }
        $release = self::release();
        if (!$release) { return $update; }
        return array('theme'=>self::SLUG, 'version'=>$release['version'],
            'url'=>self::REPOSITORY, 'package'=>$release['package'], 'requires'=>'6.1', 'requires_php'=>'7.4');
    }

    /** Refresh only this theme's native update entry, without any custom admin UI. */
    public static function refresh() {
        if (!current_user_can('update_themes')) { return; }
        // WordPress's own "Check again" must bypass both layers of our cache.
        if (($GLOBALS['pagenow'] ?? '') === 'update-core.php' && ($_GET['force-check'] ?? '') === '1') {
            delete_site_transient(self::CACHE);
            delete_site_transient(self::CHECKED);
        }
        if (get_site_transient(self::CHECKED)) { return; }
        set_site_transient(self::CHECKED, 1, 15 * MINUTE_IN_SECONDS);
        $theme = wp_get_theme(self::SLUG);
        if (!$theme->exists()) { return; }
        $update = self::update(false, array('UpdateURI'=>$theme->get('UpdateURI')), self::SLUG, array());
        if (!$update) { return; }
        $state = get_site_transient('update_themes');
        if (!is_object($state)) { $state = new stdClass(); }
        foreach (array('response', 'no_update', 'checked') as $key) {
            if (!isset($state->$key) || !is_array($state->$key)) { $state->$key = array(); }
        }
        $update['new_version'] = $update['version'];
        $state->checked[self::SLUG] = $theme->get('Version');
        unset($state->response[self::SLUG], $state->no_update[self::SLUG]);
        if (version_compare($update['version'], $theme->get('Version'), '>')) {
            $state->response[self::SLUG] = $update;
        } else {
            $state->no_update[self::SLUG] = $update;
        }
        set_site_transient('update_themes', $state);
    }

    public static function download($reply, $package, $upgrader, $extra) {
        if ($reply !== false || ($extra['theme'] ?? '') !== self::SLUG) { return $reply; }
        $release = self::release();
        if (!$release || $package !== $release['package']) {
            return new WP_Error('shades_theme_package', 'The theme update is not the published Shades GitHub package.');
        }
        if (!function_exists('download_url')) { require_once ABSPATH . 'wp-admin/includes/file.php'; }
        $file = download_url($package, 180);
        if (is_wp_error($file)) { return $file; }
        if (!hash_equals($release['sha256'], hash_file('sha256', $file))) {
            wp_delete_file($file);
            return new WP_Error('shades_theme_checksum', 'The theme archive does not match the published GitHub release.');
        }
        return $file;
    }

    public static function clear($upgrader, $options) {
        if (($options['type'] ?? '') !== 'theme') { return; }
        $themes = (array) ($options['themes'] ?? array($options['theme'] ?? ''));
        if (!in_array(self::SLUG, $themes, true)) { return; }
        delete_site_transient(self::CACHE);
        delete_site_transient(self::CHECKED);
    }
}
Shades_Theme_GitHub_Updates::boot();
