<?php
if(is_page()||is_singular(['shades_stay','shades_experience'])){shades_render_page();return;}
get_header(); ?><main class="sec"><div class="wrap"><?php if(have_posts()):while(have_posts()):the_post(); ?><article><h1><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h1><?php the_content(); ?></article><?php endwhile;the_posts_navigation();else: ?><h1><?php esc_html_e('Nothing found','shades-v66'); ?></h1><?php endif; ?></div></main><?php get_footer();
