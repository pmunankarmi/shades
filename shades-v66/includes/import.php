<?php
defined('ABSPATH') || exit;
function shades_import_media($relative){
 $existing=get_posts(['post_type'=>'attachment','post_status'=>'inherit','posts_per_page'=>1,'fields'=>'ids','meta_key'=>'_shades_asset','meta_value'=>$relative,'suppress_filters'=>true,'lang'=>'']);if($existing)return (int)$existing[0];
 $base=realpath(get_template_directory().'/assets');$source=realpath($base.'/'.$relative);if(!$source||strpos($source,$base.DIRECTORY_SEPARATOR)!==0)throw new RuntimeException('Missing media '.$relative);
 $upload=wp_upload_dir();$folder=$upload['basedir'].'/shades-v66';wp_mkdir_p($folder);$filename=substr(sha1($relative),0,8).'-'.basename($relative);$dest=$folder.'/'.$filename;copy($source,$dest);
 $mime=wp_check_filetype($dest)['type'];if(substr($relative,-4)==='.svg')$mime='image/svg+xml';$id=wp_insert_attachment(['post_title'=>ucwords(str_replace(['-','_'],' ',pathinfo($relative,PATHINFO_FILENAME))),'post_mime_type'=>$mime,'post_status'=>'inherit'],$dest);
 if(is_wp_error($id))throw new RuntimeException($id->get_error_message());update_post_meta($id,'_shades_asset',$relative);
 if($mime!=='image/svg+xml'){$size=@getimagesize($dest);if($size)wp_update_attachment_metadata($id,['width'=>$size[0],'height'=>$size[1],'file'=>'shades-v66/'.$filename,'sizes'=>[]]);}
 return $id;
}
function shades_seed_field($f,$value,$where,$group){update_field('field_'.$group.'_'.$f['name'],$value,$where);}
function shades_run_import($from_admin=false){
 if(!(defined('WP_CLI')&&WP_CLI)&&!($from_admin&&current_user_can('manage_options')&&current_action()==='admin_post_shades_theme_import'))throw new RuntimeException('Use the authenticated theme setup screen or WP-CLI.');
 if(!function_exists('update_field')||!function_exists('pll_set_post_language'))throw new RuntimeException('Activate ACF Pro and Polylang first.');
 $pages=get_option('shades_v66_pages',[]);$manifest=shades_json('manifest.json');uksort($manifest,function($a,$b){$da=$a===''?-1:substr_count($a,'/');$db=$b===''?-1:substr_count($b,'/');return $da===$db?strcmp($a,$b):$da<=>$db;});$media=[];
 foreach(shades_json('media.json') as $asset)$media[$asset]=shades_import_media($asset);
 foreach(['en','ar'] as $lang){foreach($manifest as $route=>$m){if((string)$route==='404')continue;$slug=$m['template'];$existing=get_posts(['post_type'=>['page','shades_stay'],'post_status'=>'any','posts_per_page'=>1,'fields'=>'ids','meta_key'=>'_shades_seed','meta_value'=>$lang.':'.$route,'suppress_filters'=>true,'lang'=>'']);
  if($existing){$pages[$lang][$route]=(int)$existing[0];continue;}
  $parent_route=strpos($route,'/')!==false?dirname($route):'';$parent=$route!==''&&strpos($route,'/')!==false?($pages[$lang][$parent_route]??0):0;
  if($route!==''&&strpos($route,'/')!==false&&!$parent){$group=wp_insert_post(['post_type'=>'page','post_status'=>'publish','post_title'=>ucfirst($parent_route),'post_name'=>basename($parent_route)]);update_post_meta($group,'_shades_group_redirect',$route);pll_set_post_language($group,$lang);wp_update_post(['ID'=>$group,'post_name'=>basename($parent_route)]);$pages[$lang][$parent_route]=$group;$parent=$group;}
  $name=$route===''?'home':basename($route);$title=$route===''?($lang==='ar'?'الرئيسية':'Home'):$m['title'];$info=shades_json($lang.'/'.$slug.'-fields.json');if($lang==='ar'&&$route!=='')$title=explode('|',$info['title'])[0];
  $id=wp_insert_post(wp_slash(['post_type'=>'page','post_title'=>$title,'post_name'=>$name,'post_parent'=>$parent,'post_status'=>'publish','post_content'=>'']),true);if(is_wp_error($id))throw new RuntimeException($id->get_error_message());
  update_post_meta($id,'_shades_seed',$lang.':'.$route);update_post_meta($id,'_shades_route',$route);update_post_meta($id,'_wp_page_template','templates/'.$slug.'.php');pll_set_post_language($id,$lang);wp_update_post(['ID'=>$id,'post_name'=>$name]);$pages[$lang][$route]=$id;
  update_post_meta($id,'shades_meta_title',$info['title']);update_post_meta($id,'shades_meta_description',$info['description']);
  foreach($info['fields'] as $f){$v=$f['default'];if(in_array($f['kind'],['i','v'],true))$v=$media[str_replace('{{asset}}','',$v)]??0;shades_seed_field($f,$v,$id,$slug);}
 }}
 update_option('shades_v66_pages',$pages,false);
 // Resolve imported editorial links only after every page exists, preserving later edits.
 foreach(['en','ar'] as $language)foreach($manifest as $route=>$m){if((string)$route==='404'||empty($pages[$language][$route]))continue;foreach(shades_json($language.'/'.$m['template'].'-fields.json')['fields'] as $f)if($f['kind']==='u'){$current=get_post_meta($pages[$language][$route],$f['name'],true);if(strpos($current,'{{')!==false)update_post_meta($pages[$language][$route],$f['name'],shades_resolve($current));}}
 foreach(['en','ar'] as $language)foreach(shades_json('global-'.$language.'.json') as $f)if($f['kind']==='u'){$current=get_option('options_'.$f['name'],'');if(strpos($current,'{{')!==false)update_option('options_'.$f['name'],shades_resolve($current));}

 foreach($pages['en'] as $route=>$m)if(isset($pages['ar'][$route]))pll_save_post_translations(['en'=>$pages['en'][$route],'ar'=>$pages['ar'][$route]]);
 foreach(['en','ar'] as $lang)foreach(shades_json('global-'.$lang.'.json') as $f){if(get_option('options_'.$f['name'],null)!==null)continue;$v=$f['default'];if($f['kind']==='u')$v=shades_resolve($v);if(in_array($f['kind'],['i','v'],true))$v=$media[str_replace('{{asset}}','',$v)]??0;shades_seed_field($f,$v,'option','global');}
 if(!get_option('shades_v66_configured')){
  update_option('show_on_front','page');update_option('page_on_front',$pages['en']['']);update_option('blogname','Shades Beach');update_option('blogdescription','');update_option('blog_public',0);update_option('permalink_structure','/%postname%/');
  $logo=shades_import_media('brand/logo-secondary-turquoise.svg');$white=shades_import_media('brand/logo-primary-white.svg');update_field('field_shades_logo',$logo,'option');update_field('field_shades_logo_white',$white,'option');set_theme_mod('custom_logo',$logo);update_field('field_shades_booking_enabled',false,'option');
  $data=shades_json('en/home.json');foreach(['phone','email','whatsapp','address'] as $key)if(isset($data['site']['contact'][$key])&&is_scalar($data['site']['contact'][$key]))update_field('field_shades_contact_'.$key,$data['site']['contact'][$key],'option');
  $locations=get_theme_mod('nav_menu_locations',[]);$menu_pairs=[];
  foreach(['en','ar'] as $lang){$menu=wp_create_nav_menu('Shades Primary '.strtoupper($lang));if(is_wp_error($menu))throw new RuntimeException($menu->get_error_message());pll_set_term_language($menu,$lang);$menu_pairs[$lang]=$menu;
   foreach(shades_json('nav-'.$lang.'.json') as $item){$id=wp_update_nav_menu_item($menu,0,['menu-item-object-id'=>$pages[$lang][$item['route']]??0,'menu-item-object'=>'page','menu-item-type'=>'post_type','menu-item-title'=>$item['label'],'menu-item-status'=>'publish']);
    foreach($item['children'] as $sub){$args=['menu-item-object-id'=>$pages[$lang][$sub['route']]??0,'menu-item-object'=>'page','menu-item-type'=>'post_type','menu-item-parent-id'=>$id,'menu-item-title'=>$sub['label'],'menu-item-status'=>'publish'];if(!empty($sub['fragment'])){$args['menu-item-type']='custom';$args['menu-item-object']='custom';$args['menu-item-url']=shades_route_url($sub['route'],$lang).'#'.$sub['fragment'];unset($args['menu-item-object-id']);}wp_update_nav_menu_item($menu,0,$args);}
   }$locations['primary_'.$lang]=$menu;
  }pll_save_term_translations($menu_pairs);set_theme_mod('nav_menu_locations',$locations);$nav=PLL()->options['nav_menus'];$nav[get_stylesheet()]=['primary_en'=>$menu_pairs,'primary_ar'=>$menu_pairs];shades_set_language_options(['nav_menus'=>$nav]);update_option('shades_v66_configured',1,false);
 }
 PLL()->model->clean_languages_cache();flush_rewrite_rules(false);return 'Imported '.count($pages['en']).' linked English/Arabic page pairs, 70 media sources, native menus and ACF options.';
}
if(defined('WP_CLI')&&WP_CLI){
 WP_CLI::add_command('shades setup',function(){
  foreach([['en','English','en_US',false],['ar','العربية','ar',true]] as $l)if(!PLL()->model->get_language($l[0]))PLL()->model->add_language(['slug'=>$l[0],'name'=>$l[1],'locale'=>$l[2],'rtl'=>$l[3],'term_group'=>$l[0]==='en'?0:1]);
  shades_set_language_options(['default_lang'=>'en','force_lang'=>1,'hide_default'=>false,'rewrite'=>true,'redirect_lang'=>true]);WP_CLI::success('English and Arabic configured. Run import in a new request.');
 });
 WP_CLI::add_command('shades import',function(){WP_CLI::success(shades_run_import());});
}
