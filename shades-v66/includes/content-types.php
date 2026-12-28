<?php
defined('ABSPATH') || exit;

function shades_stay_catalog(){
 return [
  'hotel-1'=>['route'=>'stay/hotel/single-room','group'=>'hotel'],
  'hotel-2'=>['route'=>'stay/hotel/double-room','group'=>'hotel'],
  'hotel-3'=>['route'=>'stay/hotel/triple-room','group'=>'hotel'],
  'chalet-1'=>['route'=>'stay/chalets/single-bedroom','group'=>'chalets'],
  'villa-1'=>['route'=>'stay/chalets/double-bedroom','group'=>'chalets'],
  'glamp-1'=>['route'=>'stay/glamping','group'=>'glamping'],
 ];
}
function shades_stay_for_route($route){foreach(shades_stay_catalog() as $type=>$item)if($item['route']===$route)return $type;return '';}

// Register before Polylang builds its translated content models.
add_filter('pll_get_post_types',function($types){$types['shades_stay']='shades_stay';$types['shades_experience']='shades_experience';return $types;});
add_filter('pll_get_taxonomies',function($types){$types['shades_stay_type']='shades_stay_type';return $types;});
add_action('init',function(){
 foreach(['shades_stay'=>['Stays','Stay','dashicons-building'],'shades_experience'=>['Experiences','Experience','dashicons-palmtree']] as $type=>$labels){
  register_post_type($type,[
   'labels'=>['name'=>$labels[0],'singular_name'=>$labels[1],'add_new_item'=>'Add '.$labels[1],'edit_item'=>'Edit '.$labels[1],'all_items'=>'All '.$labels[0]],
   'public'=>true,'show_in_rest'=>true,'has_archive'=>false,'rewrite'=>false,'query_var'=>true,
   'menu_icon'=>$labels[2],'menu_position'=>$type==='shades_stay'?21:22,
   'supports'=>['title','editor','excerpt','thumbnail','revisions','page-attributes'],
  ]);
 }
 register_taxonomy('shades_stay_type',['shades_stay'],[
  'labels'=>['name'=>'Stay Types','singular_name'=>'Stay Type','add_new_item'=>'Add Stay Type'],
  'public'=>true,'show_in_rest'=>true,'show_admin_column'=>true,'hierarchical'=>true,'rewrite'=>false,
 ]);
},0);

function shades_content_permalink($post){
 $lang=shades_lang($post->ID);
 if($post->post_type==='shades_stay'){
  $route=get_post_meta($post->ID,'_shades_route',true);
  if(!shades_stay_for_route($route))$route='stay/'.$post->post_name;
 }else{$route='experience/'.$post->post_name;}
 return home_url('/'.$lang.'/'.trim($route,'/').'/');
}
function shades_content_language_link($html,$id,$lang){
 if(!in_array(get_post_type($id),['shades_stay','shades_experience'],true)||!function_exists('pll_get_post'))return $html;
 $other=$lang==='en'?'ar':'en';$translation=pll_get_post($id,$other);
 $url=$translation?get_permalink($translation):shades_route_url(get_post_type($id)==='shades_stay'?'stay':'experience',$other);
 return preg_replace_callback('~<a\b[^>]*aria-label="(?:Switch[^\"]*|التبديل[^\"]*)"[^>]*>~u',function($match)use($url,$other){
  $anchor=preg_replace_callback('~href="[^"]*"~',function()use($url){return 'href="'.esc_url($url).'"';},$match[0],1);
  return preg_replace('~aria-label="[^"]*"~','aria-label="'.($other==='en'?'Switch to English':'Switch to Arabic').'"',$anchor,1);
 },$html,1);
}
add_filter('post_type_link',function($url,$post){return in_array($post->post_type,['shades_stay','shades_experience'],true)?shades_content_permalink($post):$url;},30,2);
add_filter('term_link',function($url,$term,$taxonomy){
 if($taxonomy!=='shades_stay_type')return $url;
 $group=get_term_meta($term->term_id,'_shades_stay_group',true);
 if(!in_array($group,['hotel','chalets','glamping'],true))return $url;
 $lang=function_exists('pll_get_term_language')?pll_get_term_language($term->term_id):'en';
 return shades_route_url('stay/'.$group,$lang?:'en');
},30,3);

// Keep the existing bilingual accommodation URLs, including /stay/glamping/.
add_filter('request',function($vars){
 if(is_admin())return $vars;
 $path=trim($GLOBALS['wp']->request??'','/');
 if(preg_match('~^(en|ar)/(stay|experience)/(.+)$~',$path,$match)){$lang=$match[1];$route=substr($path,3);}
 elseif(preg_match('~^(stay|experience)/(.+)$~',$path,$old)){$lang=function_exists('pll_default_language')?pll_default_language('slug'):'en';$lang=in_array($lang,['en','ar'],true)?$lang:'en';$route=$path;$match=[$path,$lang,$old[1],$old[2]];}
 else return $vars;
 $canonical_path=$lang.'/'.$route;$map=get_option('shades_v66_pages',[]);
 $candidate=$map[$lang][$route]??0;
 if(!$candidate||get_post_type($candidate)!=='shades_stay'){
  $type=$match[2]==='stay'?'shades_stay':'shades_experience';$candidate=0;
  foreach(get_posts(['post_type'=>$type,'post_status'=>'publish','name'=>basename($route),'numberposts'=>-1,'lang'=>$lang,'suppress_filters'=>false]) as $post){
   if(trim(wp_parse_url(shades_content_permalink($post),PHP_URL_PATH),'/')===$canonical_path){$candidate=$post->ID;break;}
  }
 }
 if(!$candidate||get_post_status($candidate)!=='publish')return $vars;
 $vars['p']=(int)$candidate;$vars['post_type']=get_post_type($candidate);$vars['lang']=$lang;
 unset($vars['pagename'],$vars['page_id'],$vars['name'],$vars['attachment'],$vars['attachment_id'],$vars['error']);
 return $vars;
},60);

function shades_content_field_value($id,$field){
 $value=get_post_meta($id,$field['name'],true);
 return $value===''||$value===false||$value===null?$field['default']:$value;
}
function shades_experience_fragment($post,$lang){
 $key=get_post_meta($post->ID,'_shades_experience_key',true);
 $manifest=shades_json('experiences/manifest.json');
 if(!isset($manifest[$key])){
  return '<div class="exp-sec acc-t1" id="'.esc_attr($post->post_name).'"><div class="wrap"><div class="feature rv"><div class="fimg">'.get_the_post_thumbnail($post->ID,'large').'</div><div class="etxt"><p class="kicker">'.esc_html(get_the_title($post)).'</p><h2>'.esc_html(get_post_meta($post->ID,'shades_experience_headline',true)?:get_the_title($post)).'</h2>'.apply_filters('the_content',$post->post_content).'</div></div></div></div>';
 }
 $info=shades_json('experiences/'.$lang.'/'.$key.'.json');
 $html=file_get_contents(__DIR__.'/../content/experiences/'.$lang.'/'.$key.'.html');$values=[];
 if(!empty($info['body_field'])&&get_post_meta($post->ID,'_shades_experience_native',true)){
  $html=preg_replace_callback('~<p\b[^>]*>\s*\{\{t:'.preg_quote($info['body_field'],'~').'\}\}\s*</p>~',function()use($post){return apply_filters('the_content',$post->post_content);},$html,1);
 }
 foreach($info['fields'] as $field){
  $value=shades_content_field_value($post->ID,$field);
  if($field['name']===$info['title_field'])$value=get_the_title($post);
  if($field['name']===$info['image_field']&&get_post_thumbnail_id($post))$value=get_post_thumbnail_id($post);
  if($field['kind']==='i'&&is_numeric($value))$value=wp_get_attachment_url((int)$value)?:$field['default'];
  $values['{{'.$field['kind'].':'.$field['name'].'}}']=$field['kind']==='t'?esc_html($value):esc_url(shades_resolve($value));
 }
 return shades_resolve(strtr($html,$values));
}
function shades_experience_items($lang){
 $items=get_posts(['post_type'=>'shades_experience','post_status'=>'publish','numberposts'=>-1,'lang'=>$lang,'orderby'=>['menu_order'=>'ASC','ID'=>'ASC'],'suppress_filters'=>false]);
 $out='';foreach($items as $item)$out.=shades_experience_fragment($item,$lang);return $out;
}
function shades_experience_nav($lang){
 $out='';foreach(get_posts(['post_type'=>'shades_experience','post_status'=>'publish','numberposts'=>-1,'lang'=>$lang,'orderby'=>['menu_order'=>'ASC','ID'=>'ASC'],'suppress_filters'=>false]) as $post){$key=get_post_meta($post->ID,'_shades_experience_key',true)?:$post->post_name;$out.='<a class="chip" href="#'.esc_attr($key).'">'.esc_html(get_the_title($post)).'</a>';}
 return $out;
}

function shades_stay_cards($lang,$group=''){
 $args=['post_type'=>'shades_stay','post_status'=>'publish','numberposts'=>-1,'lang'=>$lang,'orderby'=>['menu_order'=>'ASC','ID'=>'ASC'],'suppress_filters'=>false];
 if($group)$args['tax_query']=[['taxonomy'=>'shades_stay_type','field'=>'term_id','terms'=>shades_stay_term($group,$lang)]];
 $cards='';$ar=$lang==='ar';$catalog=shades_stay_catalog();$data=shades_json($lang.'/home.json');$items=[];
 foreach($data['stays']['items'] as $item)$items[$item['id']]=$item;
 foreach(get_posts($args) as $post){
  $type=get_post_meta($post->ID,'shades_stay_booking_type',true);$hotel=isset($catalog[$type])&&$catalog[$type]['group']==='hotel';
  $image=get_the_post_thumbnail($post->ID,'large',['loading'=>'lazy']);
  if(!$image&&isset($catalog[$type])){$schema=shades_json($lang.'/'.str_replace('/','-',$catalog[$type]['route']).'-fields.json');foreach($schema['fields'] as $field)if($field['kind']==='i'){$src=shades_content_field_value($post->ID,$field);$src=is_numeric($src)?wp_get_attachment_url((int)$src):shades_resolve($src);$image='<img loading="lazy" decoding="async" src="'.esc_url($src).'" alt="'.esc_attr(get_the_title($post)).'">';break;}}
  $url=get_permalink($post);$label=$ar?($hotel?'الفندق':($type==='glamp-1'?'التخييم الفاخر':'الشاليهات')):($hotel?'Hotel':($type==='glamp-1'?'Glamping':'Chalets'));
  $capacity=$items[$type]['guests_per_booking']??null;
  $cards.='<article class="scard acc-'.esc_attr($items[$type]['accent']??'t1').'"><a class="scard-img" href="'.esc_url($url).'">'.$image.'</a><div class="scard-body"><p class="kicker">'.esc_html($label).'</p><h3><a href="'.esc_url($url).'">'.esc_html(get_the_title($post)).'</a></h3><div class="scard-meta">'.($capacity?esc_html($ar?('حتى '.$capacity.' ضيف'):('Up to '.$capacity.' guests')):'').'</div><div class="scard-price"><b class="on-req">'.esc_html($hotel?($ar?'السعر عند الطلب':'Price on request'):($ar?'تحقّق من التوفّر':'Check availability')).'</b></div><div class="scard-foot">';
  if(isset($catalog[$type]))$cards.='<a class="btn btn-primary" href="'.esc_url(add_query_arg('type',$type,shades_route_url('book/stay',$lang))).'">'.esc_html($ar?'احجز إقامتك':'Book this stay').'</a>';
  $cards.='<a class="btn btn-outline" href="'.esc_url($url).'">'.esc_html($ar?'التفاصيل':'Details').'</a></div></div></article>';
 }
 return $cards;
}
function shades_stay_term($group,$lang){$terms=get_option('shades_stay_terms',[]);return (int)($terms[$lang][$group]??0);}

// Read the same translated native Stay entries for booking cards and their summaries.
function shades_booking_stay_posts($lang){
 static $cache=[];if(isset($cache[$lang]))return $cache[$lang];$cache[$lang]=[];
 if(!get_option('shades_content_migrated'))return $cache[$lang];
 foreach(get_posts(['post_type'=>'shades_stay','post_status'=>'publish','numberposts'=>-1,'lang'=>$lang,'orderby'=>['menu_order'=>'ASC','ID'=>'ASC'],'suppress_filters'=>false]) as $post){
  $type=get_post_meta($post->ID,'shades_stay_booking_type',true);if(isset(shades_stay_catalog()[$type])&&!isset($cache[$lang][$type]))$cache[$lang][$type]=$post;
 }
 return $cache[$lang];
}
function shades_booking_stay_items($items,$lang){
 $posts=shades_booking_stay_posts($lang);foreach($items as &$item)if(isset($posts[$item['id']]))$item['name'][$lang]=wp_strip_all_tags(get_the_title($posts[$item['id']]));unset($item);return $items;
}
function shades_booking_stay_cards($html,$lang){
 $posts=shades_booking_stay_posts($lang);if(!$posts)return $html;
 return preg_replace_callback('~<article\b[^>]*data-bk-card="([^"]+)"[^>]*>.*?</article>~s',function($m)use($posts){
  $post=$posts[$m[1]]??null;if(!$post)return $m[0];$card=$m[0];$title=get_the_title($post);
  $card=preg_replace_callback('~<h3>.*?</h3>~s',function()use($title){return '<h3>'.esc_html($title).'</h3>';},$card,1);
  $image=get_the_post_thumbnail($post->ID,'large',['loading'=>'lazy','decoding'=>'async']);
  if($image)$card=preg_replace_callback('~(<div class="bk-img">).*?(</div>)~s',function($im)use($image){return $im[1].$image.$im[2];},$card,1);
  $card=preg_replace_callback('~<a\b[^>]*class="[^"]*bk-more[^"]*"[^>]*>~',function($a)use($post,$title){$link=preg_replace('~href="[^"]*"~','href="'.esc_url(get_permalink($post)).'"',$a[0]);return preg_replace('~aria-label="[^"]*"~','aria-label="'.esc_attr($title).'"',$link);},$card,1);
  return preg_replace_callback('~<button\b[^>]*class="bk-pick"[^>]*>~',function($a)use($title){return preg_replace_callback('~aria-label="[^"]*"~',function()use($title){return 'aria-label="'.esc_attr($title).'"';},$a[0]);},$card,1);
 },$html);
}

function shades_content_template($html,$id,$route,$lang){
 if($route==='stay')$html=shades_booking_stay_cards($html,$lang);
 if(is_singular('shades_stay')&&!isset(shades_stay_catalog()[get_post_meta($id,'shades_stay_booking_type',true)])){
  $post=get_post($id);$body='<main id="main"><section class="sec"><div class="wrap"><h1 class="display">'.esc_html(get_the_title($post)).'</h1>'.get_the_post_thumbnail($id,'large').'<p>'.esc_html(get_the_excerpt($post)).'</p></div></section></main>';
  return preg_replace_callback('~<main\b[^>]*>.*?</main>~s',function()use($body){return $body;},$html,1);
 }
 if(is_singular('shades_experience')){
  $post=get_post($id);$body='<main id="main"><section class="sec"><div class="wrap"><p class="kicker">'.esc_html($lang==='ar'?'تجربة شيدز':'The experience').'</p><h1 class="display">'.esc_html(get_the_title($post)).'</h1></div></section>'.shades_experience_fragment($post,$lang).'</main>';
  return preg_replace_callback('~<main\b[^>]*>.*?</main>~s',function()use($body){return $body;},$html,1);
 }
 if(strpos($html,'{{experience_items}}')!==false){
  $items=shades_experience_items($lang);
  // Before migration, render original editable page fields from the extracted layouts.
  if(!$items)foreach(shades_json('experiences/manifest.json') as $key=>$item)$items.=file_get_contents(__DIR__.'/../content/experiences/'.$lang.'/'.$key.'.html');
  $html=str_replace('{{experience_items}}',$items,$html);
  if(get_option('shades_content_migrated')){$nav=shades_experience_nav($lang);$html=preg_replace_callback('~(<div class="exp-nav">).*?(</div>)~s',function($match)use($nav){return $match[1].$nav.$match[2];},$html,1);}
 }
 if(get_option('shades_content_migrated')&&in_array($route,['stay','stay/hotel','stay/chalets'],true)){
  $cards=shades_stay_cards($lang,$route==='stay'?'':basename($route));
  if($cards)$html=preg_replace_callback('~(<div\b[^>]*class="sgrid"[^>]*>).*?(</article>\s*</div>)~s',function($match)use($cards){return $match[1].$cards.'</div>';},$html,1);
 }
 return $html;
}

function shades_migrate_content(){
 if(!function_exists('pll_set_post_language')||!function_exists('update_field'))throw new RuntimeException('Activate Polylang and ACF Pro first.');
 $pages=get_option('shades_v66_pages',[]);$terms=get_option('shades_stay_terms',[]);$backup=get_option('shades_content_before_migration',[]);
 foreach(['en','ar'] as $lang)foreach(['hotel'=>['Hotel','الفندق'],'chalets'=>['Chalets','الشاليهات'],'glamping'=>['Glamping','التخييم الفاخر']] as $group=>$labels){
  $term=$terms[$lang][$group]??0;
  if(!$term||!term_exists((int)$term,'shades_stay_type')){$result=wp_insert_term($labels[$lang==='en'?0:1],'shades_stay_type',['slug'=>$group.($lang==='en'?'':'-ar')]);if(is_wp_error($result)){if($result->get_error_code()==='term_exists')$result=['term_id'=>(int)$result->get_error_data()];else throw new RuntimeException($result->get_error_message());}$term=(int)$result['term_id'];$terms[$lang][$group]=$term;}
  pll_set_term_language($term,$lang);update_term_meta($term,'_shades_stay_group',$group);
 }
 update_option('shades_stay_terms',$terms,false);
 foreach(['hotel','chalets','glamping'] as $group)pll_save_term_translations(['en'=>$terms['en'][$group],'ar'=>$terms['ar'][$group]]);
 $count=0;
 foreach(['en','ar'] as $lang)foreach(shades_stay_catalog() as $type=>$item){
  $id=$pages[$lang][$item['route']]??0;if(!$id||!in_array(get_post_type($id),['page','shades_stay'],true))continue;
  if(!isset($backup[$id])){$backup[$id]=['post_type'=>get_post_type($id),'post_parent'=>wp_get_post_parent_id($id),'post_name'=>get_post_field('post_name',$id)];update_option('shades_content_before_migration',$backup,false);}
  $result=wp_update_post(['ID'=>$id,'post_type'=>'shades_stay','menu_order'=>$count],true);if(is_wp_error($result))throw new RuntimeException($result->get_error_message());
  update_post_meta($id,'shades_stay_booking_type',$type);update_post_meta($id,'_shades_stay_booking_type','field_shades_stay_booking_type');wp_set_object_terms($id,[$terms[$lang][$item['group']]],'shades_stay_type');
  $schema=shades_json($lang.'/'.str_replace('/','-',$item['route']).'-fields.json');
  if(!has_post_thumbnail($id))foreach($schema['fields'] as $field)if($field['kind']==='i'){$image=shades_content_field_value($id,$field);if(is_numeric($image))set_post_thumbnail($id,(int)$image);break;}
  foreach(get_posts(['post_type'=>'nav_menu_item','post_status'=>'any','numberposts'=>-1,'meta_key'=>'_menu_item_object_id','meta_value'=>$id,'suppress_filters'=>true]) as $menu_item){update_post_meta($menu_item->ID,'_menu_item_object','shades_stay');clean_post_cache($menu_item->ID);}
  $count++;
 }
 $experiences=get_option('shades_experience_posts',[]);
 foreach(['en','ar'] as $lang){$parent=$pages[$lang]['experience']??0;if(!$parent)continue;
  foreach(shades_json('experiences/manifest.json') as $key=>$item){
   $id=$experiences[$lang][$key]??0;
   $info=shades_json('experiences/'.$lang.'/'.$key.'.json');
   if(!$id||get_post_type($id)!=='shades_experience'){
    $title='';foreach($info['fields'] as $field)if($field['name']===$info['title_field'])$title=shades_content_field_value($parent,$field);
    $status=get_post_status($parent);if(!in_array($status,['publish','private','draft','pending'],true))$status='draft';
    $id=wp_insert_post(wp_slash(['post_type'=>'shades_experience','post_title'=>$title,'post_name'=>$key,'post_status'=>$status,'menu_order'=>$item['order']]),true);if(is_wp_error($id))throw new RuntimeException($id->get_error_message());
    update_post_meta($id,'_shades_experience_key',$key);pll_set_post_language($id,$lang);wp_update_post(['ID'=>$id,'post_name'=>$key]);
    foreach($info['fields'] as $field){$value=shades_content_field_value($parent,$field);update_post_meta($id,$field['name'],$value);update_post_meta($id,'_'.$field['name'],'field_experience_'.$field['name']);if($field['name']===$info['image_field']&&is_numeric($value))set_post_thumbnail($id,(int)$value);}
    $experiences[$lang][$key]=$id;update_option('shades_experience_posts',$experiences,false);
   }
   if(!get_post_meta($id,'_shades_experience_native',true)){
    foreach($info['fields'] as $field)if($field['name']===($info['body_field']??'')&&get_post_field('post_content',$id)==='')wp_update_post(wp_slash(['ID'=>$id,'post_content'=>esc_html(shades_content_field_value($id,$field))]));
    update_post_meta($id,'_shades_experience_native',1);
   }
  }
 }
 foreach($experiences['en']??[] as $key=>$id)if(!empty($experiences['ar'][$key]))pll_save_post_translations(['en'=>$id,'ar'=>$experiences['ar'][$key]]);
 update_option('shades_content_migrated',1,false);clean_post_cache($pages['en']['experience']??0);
 return 'Organized '.$count.' existing stay entries and '.(count($experiences['en']??[])+count($experiences['ar']??[])).' experience entries. Existing IDs, translations and fields were preserved.';
}

add_action('admin_post_shades_theme_content',function(){
 shades_setup_permission('content');try{$message=shades_migrate_content();}catch(Throwable $error){wp_die(esc_html($error->getMessage()));}
 wp_safe_redirect(admin_url('themes.php?page=shades-theme-setup&organized=1'));exit;
});
add_action('save_post_shades_stay',function($id,$post){
 if(wp_is_post_revision($id)||wp_is_post_autosave($id))return;
 $catalog=shades_stay_catalog();$type=get_post_meta($id,'shades_stay_booking_type',true);
 if(isset($catalog[$type]))update_post_meta($id,'_wp_page_template','templates/'.str_replace('/','-',$catalog[$type]['route']).'.php');
},30,2);
add_action('acf/save_post',function($id){
 if(!is_numeric($id)||get_post_type($id)!=='shades_stay')return;
 $catalog=shades_stay_catalog();$type=get_post_meta($id,'shades_stay_booking_type',true);
 if(isset($catalog[$type]))update_post_meta($id,'_wp_page_template','templates/'.str_replace('/','-',$catalog[$type]['route']).'.php');
},30);
if(defined('WP_CLI')&&WP_CLI)WP_CLI::add_command('shades organize',function(){WP_CLI::success(shades_migrate_content());});

add_action('acf/init',function(){
 if(!function_exists('acf_add_local_field_group'))return;
 $choices=[];foreach(shades_json('en/home.json')['stays']['items'] as $item)$choices[$item['id']]=$item['name']['en'];
 acf_add_local_field_group(['key'=>'group_shades_stay_settings','title'=>'Stay settings','fields'=>[
  ['key'=>'field_shades_stay_booking_type','name'=>'shades_stay_booking_type','label'=>'Accommodation layout and booking type','type'=>'select','allow_null'=>1,'choices'=>$choices,'instructions'=>'Choose the matching accommodation already offered by the booking service. New entries do not create accommodation inventory in that service.'],
 ],'location'=>[[['param'=>'post_type','operator'=>'==','value'=>'shades_stay']]]]);
 $id=(int)($_GET['post']??$_POST['post_ID']??0);$lang=$id?shades_lang($id):'en';
 foreach(shades_json('experiences/manifest.json') as $key=>$item){
  $info=shades_json('experiences/'.$lang.'/'.$key.'.json');$fields=[];
  foreach($info['fields'] as $field){if(in_array($field['name'],[$info['title_field'],$info['image_field'],$info['body_field']??''],true))continue;$fields[]=shades_acf_field($field,'experience');}
  acf_add_local_field_group(['key'=>'group_shades_experience_'.$key,'title'=>'Experience content','fields'=>$fields,'location'=>[[['param'=>'post_type','operator'=>'==','value'=>'shades_experience'],['param'=>'post','operator'=>'==','value'=>(string)($id&&get_post_meta($id,'_shades_experience_key',true)===$key?$id:-1)]]]]);
 }
 acf_add_local_field_group(['key'=>'group_shades_experience_settings','title'=>'Experience settings','fields'=>[['key'=>'field_shades_experience_headline','name'=>'shades_experience_headline','label'=>'Headline (new experiences)','type'=>'text','instructions'=>'New experiences use their title, headline, featured image and classic editor content.']],'location'=>[[['param'=>'post_type','operator'=>'==','value'=>'shades_experience']]]]);
},20);
