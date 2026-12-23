<?php
// Local WordPress integration checks. Temporary edits and fixtures are restored.
if(!defined('ABSPATH')||wp_get_environment_type()!=='local')throw new RuntimeException('Use local WordPress only.');
$checks=0;$assert=function($condition,$message)use(&$checks){if(!$condition)throw new RuntimeException($message);$checks++;};
$assert(post_type_exists('shades_stay')&&post_type_exists('shades_experience'),'content types registered');
$assert(pll_is_translated_post_type('shades_stay')&&pll_is_translated_post_type('shades_experience')&&pll_is_translated_taxonomy('shades_stay_type'),'Polylang supports both types and taxonomy');
$pages=get_option('shades_v66_pages');$experiences=get_option('shades_experience_posts');
$before=[get_posts(['post_type'=>'shades_stay','numberposts'=>-1,'fields'=>'ids','suppress_filters'=>true]),get_posts(['post_type'=>'shades_experience','numberposts'=>-1,'fields'=>'ids','suppress_filters'=>true])];
shades_migrate_content();
$after=[get_posts(['post_type'=>'shades_stay','numberposts'=>-1,'fields'=>'ids','suppress_filters'=>true]),get_posts(['post_type'=>'shades_experience','numberposts'=>-1,'fields'=>'ids','suppress_filters'=>true])];
$assert($before===$after,'repeated migration must preserve IDs and counts');
$assert(count($before[0])===12&&count($before[1])===18,'six stays and nine experiences in each language');
foreach(['en','ar'] as $lang){
 foreach(shades_stay_catalog() as $type=>$item){
  $id=$pages[$lang][$item['route']];
  $assert(get_post_type($id)==='shades_stay'&&pll_get_post_language($id)===$lang,'stay ID and language retained');
  $assert(wp_parse_url(get_permalink($id),PHP_URL_PATH)==='/'.$lang.'/'.$item['route'].'/','stay permalink retained');
  $assert(has_term(shades_stay_term($item['group'],$lang),'shades_stay_type',$id),'correct stay type assigned');
  $assert(pll_get_post($id,$lang==='en'?'ar':'en')===($pages[$lang==='en'?'ar':'en'][$item['route']]),'stay translation link retained');
  $GLOBALS['wp']->request=$lang.'/'.$item['route'];$vars=apply_filters('request',['pagename'=>$item['route'],'lang'=>$lang]);
  $assert(($vars['p']??0)===$id&&($vars['post_type']??'')==='shades_stay','legacy stay route resolves to CPT ID');
  if($lang==='en'){$GLOBALS['wp']->request=$item['route'];$alias=apply_filters('request',['pagename'=>$item['route']]);$assert(($alias['p']??0)===$id&&($alias['post_type']??'')==='shades_stay','old language-neutral stay link resolves to the same entry');}
 }
 foreach($experiences[$lang] as $key=>$id){
  $assert(pll_get_post($id,$lang==='en'?'ar':'en')===$experiences[$lang==='en'?'ar':'en'][$key],'experience translation pair');
  $html=shades_experience_fragment(get_post($id),$lang);
  $assert(strpos($html,'{{')===false&&strpos($html,'id="'.$key.'"')!==false,'experience bindings and original anchors resolve');
  $sample='<a class="tool" href="/old-overview/" aria-label="Switch to Arabic">Language</a>';
  $linked=shades_content_language_link($sample,$id,$lang);
  $assert(strpos($linked,esc_url(get_permalink(pll_get_post($id,$lang==='en'?'ar':'en'))))!==false,'experience language switch links the matching translated entry');
 }
}
$id=$experiences['en']['beach'];$old=get_post_field('post_content',$id);$old_title=get_the_title($id);
try{
 wp_update_post(['ID'=>$id,'post_title'=>'Temporary experience heading','post_content'=>'Temporary editorial description']);
 $assert(strpos(shades_experience_items('en'),'Temporary editorial description')!==false,'classic editor changes flow to overview');
 $assert(strpos(shades_experience_nav('en'),'Temporary experience heading')!==false,'title changes flow to navigation');
}finally{wp_update_post(wp_slash(['ID'=>$id,'post_title'=>$old_title,'post_content'=>$old]));}
$id=$pages['en']['stay/hotel/single-room'];$old=get_the_title($id);
try{wp_update_post(['ID'=>$id,'post_title'=>'Temporary room heading']);$assert(strpos(shades_stay_cards('en','hotel'),'Temporary room heading')!==false,'native stay title flows to category cards');}
finally{wp_update_post(wp_slash(['ID'=>$id,'post_title'=>$old]));}
$fixture=wp_insert_post(['post_type'=>'shades_experience','post_status'=>'publish','post_title'=>'Temporary new experience','post_name'=>'temporary-new-experience','post_content'=>'New experience content']);
try{
 pll_set_post_language($fixture,'en');
 $assert(strpos(shades_experience_items('en'),'New experience content')!==false,'new experience appears without a source layout');
 $GLOBALS['wp']->request='en/experience/'.get_post_field('post_name',$fixture);$vars=apply_filters('request',['pagename'=>'experience/'.get_post_field('post_name',$fixture),'lang'=>'en']);
 $assert(($vars['p']??0)===$fixture,'new experience URL resolves');
}finally{wp_delete_post($fixture,true);}
echo "Passed $checks content type, URL, translation, migration and editorial checks. Temporary edits restored; no service requests.\n";
