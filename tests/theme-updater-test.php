<?php
// Isolated WordPress contract fixtures; no network requests or booking calls.
define('ABSPATH',__DIR__);define('MINUTE_IN_SECONDS',60);
class WP_Error { public $code;function __construct($code,...$rest){$this->code=$code;} }
function add_filter(...$args){$GLOBALS['hooks'][]=$args[0];}function add_action(...$args){$GLOBALS['hooks'][]=$args[0];}
function get_site_transient($k){return $GLOBALS['cache'][$k]??false;}
function set_site_transient($k,$v,$ttl=0){$GLOBALS['cache'][$k]=$v;}
function delete_site_transient($k){unset($GLOBALS['cache'][$k]);}
function wp_safe_remote_get($u,$a){$GLOBALS['requests'][]=$u;return $GLOBALS['response'];}
function is_wp_error($v){return $v instanceof WP_Error;}
function wp_remote_retrieve_response_code($v){return $v['status'];}function wp_remote_retrieve_body($v){return $v['body'];}
function current_user_can($c){return $GLOBALS['can_update']??true;}
class ThemeFixture {function exists(){return true;}function get($key){return $key==='Version'?($GLOBALS['installed']??'1.0.3'):'https://github.com/pmunankarmi/shades';}}
function wp_get_theme($slug){return new ThemeFixture();}
function download_url($url,$timeout){$GLOBALS['download_request']=$url;return $GLOBALS['download_file'];}
function wp_delete_file($file){unlink($file);}
require __DIR__.'/../shades-v66/includes/github-updates.php';
$checks=0;function check($v,$m){global $checks;$checks++;if(!$v)throw new RuntimeException($m);}
$package='https://github.com/pmunankarmi/shades/releases/download/v1.0.4/shades-v66.zip';
$body=['tag_name'=>'v1.0.4','draft'=>false,'prerelease'=>false,'assets'=>[['name'=>'shades-v66.zip','browser_download_url'=>$package,'digest'=>'sha256:'.hash('sha256','verified theme')]]];
function fixture($body,$status=200){delete_site_transient(Shades_Theme_GitHub_Updates::CACHE);delete_site_transient(Shades_Theme_GitHub_Updates::CHECKED);$GLOBALS['response']=['status'=>$status,'body'=>json_encode($body)];}
fixture($body);$data=['UpdateURI'=>'https://github.com/pmunankarmi/shades'];
$u=Shades_Theme_GitHub_Updates::update(false,$data,'shades-v66',[]);
check($u['version']==='1.0.4'&&$u['package']===$package,'release becomes native theme update');
Shades_Theme_GitHub_Updates::release();check(count($GLOBALS['requests'])===1,'release metadata cached');
check(Shades_Theme_GitHub_Updates::update('existing',$data,'other-theme',[])==='existing','other themes unchanged');
check(Shades_Theme_GitHub_Updates::update('existing',['UpdateURI'=>'https://github.com/other/repo'],'shades-v66',[])==='existing','different update repository unchanged');
$state=(object)['response'=>['other'=>['new_version'=>'9.0.0']],'last_checked'=>123];set_site_transient('update_themes',$state);
Shades_Theme_GitHub_Updates::refresh();$state=get_site_transient('update_themes');
check($state->response['shades-v66']['new_version']==='1.0.4','standard update transient populated');
check(isset($state->response['other'])&&$state->last_checked===123,'unrelated updates and timestamps preserved');
$GLOBALS['installed']='1.0.4';delete_site_transient(Shades_Theme_GitHub_Updates::CHECKED);Shades_Theme_GitHub_Updates::refresh();
check(!isset($state->response['shades-v66'])&&isset($state->no_update['shades-v66']),'installed release is current without downgrade');
$GLOBALS['installed']='2.0.0';delete_site_transient(Shades_Theme_GitHub_Updates::CHECKED);Shades_Theme_GitHub_Updates::refresh();
check(!isset($state->response['shades-v66']),'older release cannot downgrade installed theme');
foreach ([array_merge($body,['draft'=>true]),array_merge($body,['prerelease'=>true]),array_merge($body,['tag_name'=>'../bad']),array_merge($body,['assets'=>[['name'=>'shades-v66.zip','browser_download_url'=>'https://example.com/theme.zip','digest'=>'sha256:'.str_repeat('a',64)]]]),array_merge($body,['assets'=>[['name'=>'shades-v66.zip','browser_download_url'=>$package]]])] as $bad){fixture($bad);check(Shades_Theme_GitHub_Updates::release()===[],'invalid or unpublished release ignored');}
fixture([],404);check(Shades_Theme_GitHub_Updates::release()===[],'missing release handled');
fixture($body);$file=tempnam(sys_get_temp_dir(),'shades-theme-');file_put_contents($file,'verified theme');$GLOBALS['download_file']=$file;
check(Shades_Theme_GitHub_Updates::download(false,$package,null,['theme'=>'shades-v66'])===$file,'official archive accepted');
check(Shades_Theme_GitHub_Updates::download(false,'https://example.com/theme.zip',null,['theme'=>'shades-v66'])->code==='shades_theme_package','foreign archive rejected');
file_put_contents($file,'corrupted theme');check(Shades_Theme_GitHub_Updates::download(false,$package,null,['theme'=>'shades-v66'])->code==='shades_theme_checksum','corrupted package rejected');check(!file_exists($file),'corrupted download removed');
check(Shades_Theme_GitHub_Updates::download('prior',$package,null,['theme'=>'shades-v66'])==='prior','prior hook result preserved');
check(Shades_Theme_GitHub_Updates::download(false,$package,null,['theme'=>'other'])===false,'other theme downloads untouched');
Shades_Theme_GitHub_Updates::clear(null,['type'=>'plugin','plugins'=>['other']]);check(get_site_transient(Shades_Theme_GitHub_Updates::CACHE)!==false,'plugin updates do not clear theme cache');
Shades_Theme_GitHub_Updates::clear(null,['type'=>'theme','themes'=>['shades-v66']]);check(get_site_transient(Shades_Theme_GitHub_Updates::CACHE)===false,'theme update clears metadata cache');
fixture($body);$GLOBALS['installed']='1.0.3';Shades_Theme_GitHub_Updates::refresh();$request_count=count($GLOBALS['requests']);
Shades_Theme_GitHub_Updates::refresh();check(count($GLOBALS['requests'])===$request_count,'ordinary admin visits remain throttled');
$GLOBALS['pagenow']='update-core.php';$_GET['force-check']='1';
$new=$body;$new['tag_name']='v1.2.2';$new['assets'][0]['browser_download_url']='https://github.com/pmunankarmi/shades/releases/download/v1.2.2/shades-v66.zip';
$GLOBALS['response']=['status'=>200,'body'=>json_encode($new)];
Shades_Theme_GitHub_Updates::refresh();
check(count($GLOBALS['requests'])===$request_count+1,'native Check again fetches fresh GitHub data despite cached metadata and throttle');
check(get_site_transient('update_themes')->response['shades-v66']['new_version']==='1.2.2','native Check again exposes the new release');
$GLOBALS['can_update']=false;$request_count=count($GLOBALS['requests']);Shades_Theme_GitHub_Updates::refresh();
check(count($GLOBALS['requests'])===$request_count,'unauthorized visitors cannot force a release check');
unset($_GET['force-check']);$GLOBALS['can_update']=true;
check(!array_intersect(['admin_menu','admin_notices','admin_post_shades_theme_check_updates'],$GLOBALS['hooks']),'no updater menu, notice or button endpoint');
echo "Passed $checks native theme updater checks; no external requests.\n";
