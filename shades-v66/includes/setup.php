<?php
defined('ABSPATH') || exit;
function shades_set_language_options($values){
 foreach($values as $key=>$value)PLL()->options[$key]=$value;
 if(is_object(PLL()->options)&&method_exists(PLL()->options,'save'))PLL()->options->save();
 else update_option('polylang',array_merge(get_option('polylang',[]),$values));
}
add_action('admin_menu',function(){add_theme_page('Shades Theme Setup','Shades Theme Setup','manage_options','shades-theme-setup','shades_setup_screen');});
function shades_setup_screen(){
 if(!current_user_can('manage_options'))return;
 echo '<div class="wrap"><h1>Shades Theme Setup</h1><p>Initialize the supplied English and Arabic pages, editable content, media and menus. Existing imported content is preserved. Use this on the designated conversion site after taking a backup.</p>';
 if(!function_exists('acf_add_options_page')||!function_exists('pll_set_post_language')){echo '<p>Activate ACF Pro and Polylang before continuing.</p></div>';return;}
 if(isset($_GET['prepared']))echo '<div class="notice notice-success"><p>Languages configured. Import the pages next.</p></div>';
 if(isset($_GET['imported']))echo '<div class="notice notice-success"><p>Pages, media and menus imported. The staging booking connection is ready.</p></div>';
 if(isset($_GET['organized']))echo '<div class="notice notice-success"><p>Existing stays and experiences are now separate content entries. Saved content, accommodation URLs and translations were preserved.</p></div>';
 foreach(['prepare'=>'1. Configure English and Arabic','import'=>'2. Import Shades pages and media','content'=>'3. Organize Stays and Experiences'] as $action=>$label){echo '<form method="post" action="'.esc_url(admin_url('admin-post.php')).'">';wp_nonce_field('shades_theme_'.$action);echo '<input type="hidden" name="action" value="shades_theme_'.$action.'">';submit_button($label,'primary','submit',false);echo '</form><p></p>';}
 echo '<p><a href="'.esc_url(home_url('/en/visit/')).'">Open booking page</a></p></div>';
}
function shades_setup_permission($action){if(!current_user_can('manage_options'))wp_die('Administrator access required.');check_admin_referer('shades_theme_'.$action);}
add_action('admin_post_shades_theme_prepare',function(){
 shades_setup_permission('prepare');
 if(!function_exists('pll_set_post_language')||!function_exists('acf_add_options_page'))wp_die('Activate ACF Pro and Polylang first.');
 if(!get_option('shades_v66_before_setup')){ $before=[];foreach(['show_on_front','page_on_front','permalink_structure','blogname','blogdescription','blog_public','polylang'] as $key)$before[$key]=get_option($key);add_option('shades_v66_before_setup',$before,'',false);}
 foreach([['en','English','en_US',false],['ar','العربية','ar',true]] as $l)if(!PLL()->model->get_language($l[0]))PLL()->model->add_language(['slug'=>$l[0],'name'=>$l[1],'locale'=>$l[2],'rtl'=>$l[3],'term_group'=>$l[0]==='en'?0:1]);
 shades_set_language_options(['default_lang'=>'en','force_lang'=>1,'hide_default'=>false,'rewrite'=>true,'redirect_lang'=>true]);PLL()->model->clean_languages_cache();
 wp_safe_redirect(admin_url('themes.php?page=shades-theme-setup&prepared=1'));exit;
});
add_action('admin_post_shades_theme_import',function(){
 shades_setup_permission('import');wp_raise_memory_limit('admin');
 if(!PLL()->model->get_language('en')||!PLL()->model->get_language('ar'))wp_die('Configure languages first.');
 try{shades_run_import(true);}catch(Throwable $e){wp_die(esc_html($e->getMessage()));}
 if(class_exists('Shades_Booking_Connector')){$o=Shades_Booking_Connector::options();if($o['target']==='staging'&&$o['base']==='https://service.shades.orionstaging.dev/api/')update_field('field_shades_booking_enabled',true,'option');}
 wp_safe_redirect(admin_url('themes.php?page=shades-theme-setup&imported=1'));exit;
});
