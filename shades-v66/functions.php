<?php
defined('ABSPATH') || exit;
add_filter('use_block_editor_for_post','__return_false',100);
add_filter('use_block_editor_for_post_type','__return_false',100);
add_filter('use_widgets_block_editor','__return_false',100);
add_action('after_setup_theme',function(){
 load_theme_textdomain('shades-v66',get_template_directory().'/languages');
 add_theme_support('title-tag'); add_theme_support('post-thumbnails'); add_theme_support('custom-logo',['flex-width'=>true,'flex-height'=>true]);
 add_theme_support('html5',['search-form','gallery','caption','style','script']);
 register_nav_menus(['primary_en'=>'Primary navigation — English','primary_ar'=>'Primary navigation — Arabic']);
});
add_action('init',function(){
 if(function_exists('pll_current_language') && !function_exists('polylang_slug_unique_slug_in_language')) require_once __DIR__.'/includes/polylang-slug.php';
},30);
function shades_json($relative){static $cache=[];if(!isset($cache[$relative]))$cache[$relative]=json_decode(file_get_contents(__DIR__.'/content/'.$relative),true)?:[];return $cache[$relative];}
function shades_lang($id=null){$lang=function_exists('pll_get_post_language')?pll_get_post_language($id?:get_queried_object_id()):'';return in_array($lang,['en','ar'],true)?$lang:((function_exists('pll_current_language') && pll_current_language()==='ar')?'ar':'en');}
function shades_option($key,$default=null){$v=function_exists('get_field')?get_field($key,'option'):get_option('options_'.$key,null);return $v===null||$v===false||$v===''?$default:$v;}
function shades_canonical_route($route){return ['book/stay'=>'stay','whats-on/jazz-night'=>'whats-on'][$route]??$route;}
function shades_route_url($route,$lang){$route=shades_canonical_route($route);$map=get_option('shades_v66_pages',[]);if(!empty($map[$lang][$route]))return get_permalink($map[$lang][$route]);return home_url('/'.$lang.'/'.($route!==''?trim($route,'/').'/':''));}
function shades_resolve($text){
 $text=str_replace('{{asset}}',get_template_directory_uri().'/assets/',(string)$text);
 return preg_replace_callback('/\{\{route:(en|ar):([^}]*)\}\}/',function($m){return shades_route_url($m[2],$m[1]);},$text);
}
function shades_render_page($route=null){
 $id=get_queried_object_id();$lang=shades_lang($id);if($route===null)$route=(string)get_post_meta($id,'_shades_route',true);
 if(is_singular('shades_experience'))$route='experience';
 if(is_singular('shades_stay')){$catalog=shades_stay_catalog();$type=get_post_meta($id,'shades_stay_booking_type',true);$route=$catalog[$type]['route']??'stay/hotel/single-room';}
 $manifest=shades_json('manifest.json');if(!isset($manifest[$route])){$route='404';status_header(404);}
 $slug=$manifest[$route]['template'];$info=shades_json($lang.'/'.$slug.'-fields.json');$data=shades_json($lang.'/'.$slug.'.json');
 $html=file_get_contents(__DIR__.'/content/'.$lang.'/'.$slug.'.html');
 $html=shades_content_template($html,$id,$route,$lang);
 $values=function_exists('get_fields')?(get_fields($id)?:[]):[];$fields=array_merge($info['fields'],shades_json('global-'.$lang.'.json'));$replacements=[];
 $stay_image='';if(is_singular('shades_stay'))foreach($info['fields'] as $field)if($field['kind']==='i'){$stay_image=$field['name'];break;}
 foreach($fields as $f){$global=strpos($f['name'],'shades_global_')===0;$v=$global?shades_option($f['name'],$f['default']):($values[$f['name']]??get_post_meta($id,$f['name'],true));if($v===''||$v===false||$v===null)$v=$f['default'];
  if($f['name']===$stay_image&&get_post_thumbnail_id($id))$v=get_post_thumbnail_id($id);
  if($f['kind']==='i'){foreach(['logo-secondary-turquoise.svg'=>'shades_logo','logo-primary-white.svg'=>'shades_logo_white'] as $filename=>$option)if(strpos($f['default'],$filename)!==false)$v=shades_option($option,$v);}
  if(in_array($f['kind'],['i','v'],true))$v=is_numeric($v)&&$v>0?(wp_get_attachment_url((int)$v)?:$f['default']):$v;
  $replacements['{{'.$f['kind'].':'.$f['name'].'}}']=$f['kind']==='t'?esc_html($v):esc_url(shades_resolve($v));
 }
 if($route===''){$dial=shades_json('dial-'.$lang.'.json');foreach($dial['stops'] as &$stop){$v=get_post_meta($id,'shades_dial_'.$stop['id'],true);if($v!=='')$stop['title']=$v;}unset($stop);foreach($dial['offers'] as $period=>&$offer)foreach(['name','time'] as $key){$v=get_post_meta($id,'shades_offer_'.$period.'_'.$key,true);if($v!=='')$offer[$key]=$v;}unset($offer);$replacements['{{dial_config}}']=esc_attr(shades_resolve(wp_json_encode($dial)));}
 $html=strtr($html,$replacements);$html=shades_resolve($html);
 $html=shades_content_language_link($html,$id,$lang);
 $primary=shades_option('shades_logo',get_theme_mod('custom_logo'));$white=shades_option('shades_logo_white');
 foreach(['logo-secondary-turquoise.svg'=>$primary,'logo-primary-white.svg'=>$white] as $filename=>$attachment){if($attachment&&($url=wp_get_attachment_url($attachment)))$html=str_replace(get_template_directory_uri().'/assets/brand/'.$filename,esc_url($url),$html);}
 // Standard WordPress menus preserve their own hierarchy and translated labels.
 $nav=wp_nav_menu(['theme_location'=>'primary_'.$lang,'echo'=>false,'container'=>false,'fallback_cb'=>false,'menu_class'=>'shades-menu']);
 if($nav)$html=preg_replace('~(<nav class="nav"[^>]*>).*?(</nav>)~s','$1'.$nav.'$2',$html,1);
 $locations=get_nav_menu_locations();$mobile='';if(!empty($locations['primary_'.$lang]))foreach(wp_get_nav_menu_items($locations['primary_'.$lang])?:[] as $item)$mobile.='<li><a href="'.esc_url($item->url).'"><span class="mi-t">'.esc_html($item->title).'</span></a></li>';if($mobile)$html=preg_replace('~<ul class="mnav-list">.*?</ul>~s','<ul class="mnav-list">'.$mobile.'</ul>',$html,1);
 foreach($data['routes'] as &$url)$url=shades_resolve($url);unset($url);
 if(isset($data['stays']['items']))$data['stays']['items']=shades_booking_stay_items($data['stays']['items'],$lang);
 $data['lang']=$lang;$data['dir']=$lang==='ar'?'rtl':'ltr';
 foreach(['phone','email','whatsapp','address'] as $key){$v=shades_option('shades_contact_'.$key);if($v!==null)$data['site']['contact'][$key]=$v;}
 $data['booking']['live_hosts']=[];$data['booking']['test_suffix']='.invalid';
 $title=get_post_meta($id,'shades_meta_title',true)?:(is_singular(['shades_stay','shades_experience'])?get_the_title($id).' | Shades Beach':$info['title']);$desc=get_post_meta($id,'shades_meta_description',true)?:$info['description'];
 ?><!doctype html><html <?php language_attributes(); ?> data-page="<?php echo esc_attr($info['page_type']); ?>" class="<?php echo esc_attr(implode(' ',$info['html_class'])); ?>"><head><meta charset="<?php bloginfo('charset'); ?>"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="description" content="<?php echo esc_attr($desc); ?>"><meta name="theme-color" content="#52C3BE"><link rel="icon" type="image/svg+xml" href="<?php echo esc_url(get_template_directory_uri().'/assets/favicon.svg'); ?>"><?php wp_head(); ?></head><body <?php body_class($info['body_class']); ?>><?php wp_body_open(); ?><?php
 echo $html; // Trusted theme templates with separately escaped editorial bindings.
 if(!is_singular('shades_experience')&&trim(get_post_field('post_content',$id)))echo '<section class="sec"><div class="wrap">'.apply_filters('the_content',get_post_field('post_content',$id)).'</div></section>';
 ?><script>window.SHADES_DATA=<?php echo wp_json_encode($data,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT); ?>;</script><?php wp_footer(); ?></body></html><?php
}
add_filter('nav_menu_submenu_css_class',function($classes){$classes[]='sub';return $classes;});
add_filter('nav_menu_css_class',function($classes){if(in_array('menu-item-has-children',$classes,true))$classes[]='has-sub';return $classes;});
add_action('wp_enqueue_scripts',function(){
 $url=get_template_directory_uri();$version=wp_get_theme(get_template())->get('Version');wp_enqueue_style('shades-design',$url.'/assets/css/shades.css',[],$version);wp_enqueue_style('shades-wordpress',$url.'/assets/css/wordpress.css',['shades-design'],$version);
 wp_enqueue_style('shades-google-fonts','https://fonts.googleapis.com/css2?family=Pacifico&family=Readex+Pro:wght@500&display=swap',[],null);
 wp_enqueue_script('shades-api',$url.'/assets/js/api.js',[],$version,true);
 wp_enqueue_script('shades-wp-bridge',$url.'/assets/js/wordpress-bridge.js',array_merge(['shades-api'],class_exists('Shades_Booking_Connector')?['shades-booking-connector','shades-visit-calendar']:[]),$version,true);
 wp_localize_script('shades-wp-bridge','ShadesThemeBooking',['enabled'=>(bool)shades_option('shades_booking_enabled',false),'assets'=>$url.'/assets/']);
 $prev='shades-wp-bridge';foreach(['shades','flows','dial','quickbook','home-fx','my'] as $name){if($name==='home-fx'&&!is_front_page())continue;wp_enqueue_script('shades-'.$name,$url.'/assets/js/'.$name.'.js',[$prev],$version,true);$prev='shades-'.$name;}
});
require_once __DIR__.'/includes/content-types.php';
require_once __DIR__.'/includes/fields.php';
require_once __DIR__.'/includes/import.php';
require_once __DIR__.'/includes/setup.php';

// Preserve old booking links, query selections and bilingual routes after V7.1.
add_action('template_redirect',function(){
 if(!is_page())return;$route=(string)get_post_meta(get_queried_object_id(),'_shades_route',true);$target=shades_canonical_route($route);
 if($route===$target)return;$url=shades_route_url($target,shades_lang());$query=wp_parse_url(wp_unslash($_SERVER['REQUEST_URI']??''),PHP_URL_QUERY);
 if($query)$url.='?'.$query;wp_safe_redirect($url,302);exit;
},5);
add_action('template_redirect',function(){if(is_page()&&($route=get_post_meta(get_queried_object_id(),'_shades_group_redirect',true))){wp_safe_redirect(shades_route_url($route,shades_lang()),302);exit;}});
// Resolve imported bilingual pages by ID before WordPress's language-neutral path cache.
add_filter('request',function($vars){
 $lang=$vars['lang']??'';$path=trim($vars['pagename']??$vars['name']??'','/');if(preg_match('~^(en|ar)/(.+)$~',$GLOBALS['wp']->request??'', $route_match)){$lang=$route_match[1];$path=trim($route_match[2],'/');}
 if(!$path||!in_array($lang,['en','ar'],true))return $vars;
 $map=get_option('shades_v66_pages',[]);
 foreach($map[$lang]??[] as $id){if(get_post_status($id)==='publish'&&get_page_uri($id)===$path){$vars['page_id']=(int)$id;unset($vars['pagename'],$vars['name'],$vars['attachment'],$vars['attachment_id'],$vars['error']);$vars['lang']=$lang;break;}}
 return $vars;
},50);

require_once __DIR__.'/includes/github-updates.php';
