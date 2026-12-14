import json
import os
import shutil
import sqlite3

SRC_DIR = 'pb_public/tentative cards'
COLLECTION_ID = 'pbc_4092854851'
STORAGE_DIR = os.path.join('pb_data', 'storage', COLLECTION_ID)
DB_PATH = 'pb_data/data.db'

CATEGORIES = [
    ('elqkjruu9kbju6r', 'Birthday', 'birthday', '', ''),
    ('79xiog9llkcbd6u', 'Animals', 'animals', '', ''),
    ('qcnp1ahols5vb2i', 'Food & Drink', 'food', '', ''),
    ('108izdo9nabniu0', 'Love & Romance', 'love', '', ''),
    ('cat000000000005', 'Thank You', 'thank-you', '', ''),
    ('cat000000000006', 'Anniversary', 'anniversary', '', ''),
    ('cat000000000007', 'Wedding & Marriage', 'wedding', '', ''),
    ('cat000000000008', 'Congratulations', 'congratulations', '', ''),
    ('cat000000000009', 'Farewell & Miss You', 'farewell', '', ''),
    ('cat000000000010', 'Holidays', 'holidays', '', ''),
    ('cat000000000011', 'Encouragement', 'encouragement', '', ''),
]

# Each entry: (slug, name, category_id, price, compare_at_price, description, source_files)
CARDS = [
    # Birthday
    (
        'floral-wreath-happy-birthday-card',
        'Floral Wreath Happy Birthday Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Hand-drawn botanical wreath with pastel blossoms and script "happy birthday" lettering on a sky-blue border.',
        ['B3GB4fVB41gxXTkkL-s3whoot-FAcDPXjyYmhs0.jpg'],
    ),
    (
        'i-ramenbered-your-birthday-card',
        'I Ramenbered Your Birthday Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Playful cup noodles pun card reading "I RAMENBERED YOUR BIRTHDAY!" on bright blue cardstock.',
        ['BgbkWv7ln_1WcYzTD_O--eory0EaBEAy9qnt140.jpg'],
    ),
    (
        'for-crying-out-loud-birthday-card',
        'For Crying Out Loud Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Cheeky illustrated baby card with "for crying out loud!" on the front and a birthday surprise inside.',
        ['Bh-pHiNlg1Wjgh7mEWe5tAztnOAoKc9TfOlaoM0_1.jpg', 'Bh-pHiNlg1Wjgh7mEWe5tAztnOAoKc9TfOlaoM0_2.jpg'],
    ),
    (
        'sweetest-birthday-ice-cream-card',
        'Sweetest Birthday Ice Cream Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Cute waffle cone illustration reading "Hope you have the sweetest birthday!" with room for a gift card.',
        ['Bi2CbnrFTqgrR-1mJfkYjDXp0G3XzHfFRkFj3o0.jpg'],
    ),
    (
        'hoppy-birthday-bunny-card',
        'Hoppy Birthday Bunny Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Sweet hand-drawn bunny card wishing someone a "HOPPY birthday!!" on sage green cardstock.',
        ['BoUxcgAB1YoLo5ir9Q39SB5vCYu9IDilzpVqjI0.jpg'],
    ),
    (
        'dino-mite-birthday-card',
        'Dino-Mite Birthday Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Cheerful orange dinosaur holding a cupcake with "Hope your birthday is DINO-MITE!" inside.',
        ['BxSPgmahXBJfTXpjs9Fg7f0VgltRO54e1-3nnc0_2.jpg', 'BxSPgmahXBJfTXpjs9Fg7f0VgltRO54e1-3nnc0_1.jpg'],
    ),
    (
        'super-pawsome-cat-birthday-card',
        'Super Pawsome Cat Birthday Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Glitter-bordered card featuring an excited kitty and "HOPE YOUR BIRTHDAY IS SUPER PAWSOME".',
        ['BzRmy0Wh1WVlO_1u29-M47aSHRm-wK6vBrALSY0.jpg'],
    ),
    (
        'a-little-wiser-cooler-birthday-card',
        'A Little Wiser Cooler Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Punny beverage cooler illustration reading "A little wiser, a little older, a little cooler!" with a raccoon detail on the back.',
        ['C-_t0mqOaWOc7u6fDGYY1nQD1CBCtHmTvxaPCQ0_1.jpg', 'C-_t0mqOaWOc7u6fDGYY1nQD1CBCtHmTvxaPCQ0_2.jpg'],
    ),
    (
        'beary-happy-birthday-cake-card',
        'Beary Happy Birthday Cake Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Adorable bear in a party hat beside a tiered birthday cake and balloons reading "HAVE A BEARY HAPPY BIRTHDAY".',
        ['C-yPl-8vJy-yuLq-c-GKP0ZjCsapibyA9MoOoQ0.jpg'],
    ),
    (
        'gnome-and-cats-happy-bday-card',
        'Gnome & Cats Happy B-Day Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Whimsical crowd of illustrated cats and a garden gnome holding a balloon for a cheerful "happy b-day".',
        ['C0rsw3HupoTiD1UVizBZFSIjIswVAldm-rS3XU0.jpg'],
    ),
    (
        'special-delivery-happy-birthday-card',
        'Special Delivery Happy Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Layered die-cut envelope cascade design reading "SPECIAL DELIVERY" and "HAPPY birthday".',
        ['C4ALiqHuhBGucMd9dYIbOZW2REKZV7P0nqDDlc0.jpg'],
    ),
    (
        'quali-tea-boba-birthday-card-pink',
        'Quali-Tea Boba Birthday Card (Pink)',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Cute smiling boba milk tea cup on a magenta border reading "HAVE A QUALI-tea BIRTHDAY!".',
        ['C9ltyngO0eRZWtcTmNQ4ROAUt7ff-xVNCkOabc0.jpg'],
    ),
    (
        'party-cats-balloon-birthday-card',
        'Party Cats Balloon Birthday Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Festive illustration of playful cats holding colorful birthday balloons.',
        ['CAMMEq-hkCtARFfQ2XsaSKImOInLaFnkMvtEDs0.jpg'],
    ),
    (
        'whisking-you-best-birthday-card',
        'Whisking You the Best Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Adorable baking bears decorating a cake with "whisking you the best birthday" calligraphy.',
        ['CAS9Lp6BlzXeAm9gvduklQm_rEl0wc-mnibXBg0.jpg'],
    ),
    (
        'happy-birthday-bird-balloons-card',
        'Happy Birthday Bird & Balloons Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Delicate watercolor balloons held by a sweet little bird on a periwinkle-bordered birthday card.',
        ['CCCwNjThyn3mFCc5agHnxVPo0sSnq8ximx1wWs0.jpg'],
    ),
    (
        'egg-cellent-birthday-pyramid-card',
        'Egg-Cellent Birthday Pyramid Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Cheerful pyramid of smiling eggs wishing someone "HAVE AN EGG-CELLENT BIRTHDAY!!".',
        ['CCSVAQ-BZ1Ny3DO6YTcChqF47ZByZrm5CEMTBM0_1.jpg'],
    ),
    (
        'dim-sum-body-say-birthday-card',
        'Dim Sum-Body Say Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Festive dim sum dumplings under party bunting asking "DIM SUM-BODY SAY IT\'S YOUR BIRTHDAY??".',
        ['CCWJpWXBO32s5kslDllBsPP_zO6VRCTGL5PeTM0.jpg'],
    ),
    (
        'monkey-balloons-happy-birthday-card',
        'Monkey & Balloons Happy Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Sweet little monkey floating with a bunch of rainbow balloons and "happy birthday" script.',
        ['CQz0zW5BPS6Tv2QWDXYxAjMZSy4sfB02aQlj-o0_1.jpg', 'CQz0zW5BPS6Tv2QWDXYxAjMZSy4sfB02aQlj-o0_2.jpg'],
    ),
    (
        'pastel-hamsters-cake-birthday-card',
        'Pastel Hamsters & Cake Birthday Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Cute pastel hamsters celebrating around a birthday cake with floating balloons.',
        ['CatgZhIO1s0rHPX9p6vdGx1tVU_snl2TNvrYs80.jpg'],
    ),
    (
        'udon-look-a-year-older-card',
        'Udon Look a Year Older Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Kawaii udon noodle bowl with tempura and egg friends reading "UDON LOOK A YEAR OLDER!".',
        ['CftqBDFuVJPMOGNT8MPgovseKjZITgssAMaWBM0.jpg'],
    ),
    (
        'soup-er-30th-birthday-dumpling-card',
        'Soup-er 30th Birthday Dumpling Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Steaming dumpling resting on a soup spoon reading "have a soup-er 30th birthday".',
        ['CkBA5fGOoBucT1xNJwHH8Iew5ypb8EbI5Ee21k0_2.jpg'],
    ),
    (
        'botanical-hibiscus-happy-bday-card',
        'Botanical Hibiscus Happy B-Day Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Hand-colored hibiscus floral bouquet on warm tangerine-bordered cardstock reading "happy b-day".',
        ['CqeJ8TCOX7JdRnkXPnY50nq5X3yvwVHJYDB8dY0.jpg'],
    ),
    (
        'happy-birthday-best-tea-boba-card',
        'Happy Birthday Best-Tea Boba Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Two smiling boba tea cups in party hats wishing "HAPPY BIRTHDAY TO MY best-tea".',
        ['Cr6CmTKuGh4PbjJZdcBMuoOx9w7JBTXt12NVww0.jpg'],
    ),
    (
        'washi-tape-candles-birthday-card',
        'Washi Tape Candles Birthday Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Geometric pastel patterned candles with "BIRTHDAY WISHES FOR YOU" on a teal-framed card.',
        ['Cu-BDFmuuMKAQzIGbgVk_Zmg-2jL3hA2zSS6Vc0.jpg'],
    ),
    (
        'quali-tea-boba-birthday-card-blue',
        'Quali-Tea Boba Birthday Card (Blue)',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Cute smiling boba tea cup on a bright teal border reading "HAVE A QUALI-tea BIRTHDAY!".',
        ['Cu-BNrkugAH3YT3ZNeQQ-RX1hSBg-1aEHETmo80.jpg'],
    ),
    (
        'lavender-sprigs-happy-birthday-card',
        'Lavender Sprigs Happy Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Delicate watercolor lavender stems with modern pink script on soft lilac cardstock.',
        ['CuLRtxyOYCNQOyq--KdfKsiaQtzPatQxf2mHwI0.jpg'],
    ),
    (
        'bear-and-gifts-happy-birthday-card',
        'Bear & Gift Boxes Happy Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Little teddy bear peeking out from wrapped presents and balloons on emerald-bordered cardstock.',
        ['CxzYiTiu4NM-ntAqLAX8Y9jkS2GuiH5FnRmx4I0.jpg'],
    ),
    (
        'puppy-howling-happy-birthday-card',
        'Puppy Howling Happy Birthday Card',
        'elqkjruu9kbju6r',
        4.99,
        0.0,
        'Sweet floppy-eared puppy howling "Happy Birthday TO YOUUUUUUU!!!" on forest-green cardstock.',
        ['CykJyyrO8WizcmJl0J6JaDqOj6R5BCLagPLmxk0.jpg'],
    ),
    (
        'sushi-good-times-roll-birthday-card',
        'Sushi Let the Good Times Roll Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Adorable onigiri, nigiri, and dango friends wishing "HAPPY BIRTHDAY! Let the good times roll!".',
        ['DAhnuLLOuBateB0mTo0F6KTYa6PHzVIfPjnhqY0.jpg'],
    ),
    (
        'snoopy-woodstock-cupcake-birthday-card',
        'Snoopy & Woodstock Cupcake Birthday Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Classic comic-inspired Snoopy and Woodstock admiring a lit birthday cupcake.',
        ['DNIr3CEOtEEQ_AJqpTDtI966e4wngb7ortuCuI0.jpg'],
    ),
    (
        'bunny-happy-1st-birthday-card',
        'Bunny Happy 1st Birthday Card',
        'elqkjruu9kbju6r',
        5.25,
        0.0,
        'Sweet pink-framed milestone card with a little bunny holding a "1" balloon for a first birthday.',
        ['DS56-nIEXpjiexyiVIqfkGzQFN29HSrOsK3XSE0.jpg'],
    ),
    (
        'hello-kitty-ballerina-birthday-card',
        'Hello Kitty Ballerina Birthday Card',
        'elqkjruu9kbju6r',
        5.50,
        0.0,
        'Sparkly pink-glitter-bordered card featuring ballerina Hello Kitty for a sweet birthday celebration.',
        ['DXCO01CDf21Znsp6495ZlUZyr4dupDgyfU89wI0.jpg'],
    ),
    (
        'rollercoaster-ride-or-die-birthday-card',
        'Rollercoaster Ride or Die Birthday Card',
        'elqkjruu9kbju6r',
        5.99,
        0.0,
        'Vibrant desert rollercoaster scene under a pastel sunrise reading "HAPPY BIRTHDAY to my RIDE OR DIE".',
        ['DaaszeyR_0hsR8i52n-Pvu4eGkkz4-yolEEYrQ0.jpg'],
    ),

    # Wedding & Marriage
    (
        'mr-and-mrs-marriage-congratulations-card',
        'Mr. & Mrs. Marriage Congratulations Card',
        'cat000000000007',
        5.99,
        0.0,
        'Minimalist "Mr. & Mrs." wedding attire cover with a hand-colored floral bouquet and "Congratulations on Your Marriage" inside.',
        ['B3GBumMhpvTeRS1b7aPWF_ieFeeZeOkNtCzHN40_1.jpg', 'B3GBumMhpvTeRS1b7aPWF_ieFeeZeOkNtCzHN40_2.jpg', 'B3GBumMhpvTeRS1b7aPWF_ieFeeZeOkNtCzHN40_3.jpg'],
    ),
    (
        'to-the-newlyweds-couple-card',
        'To the Newlyweds Couple Card',
        'cat000000000007',
        5.99,
        0.0,
        'Charming illustrated bride and groom waving on a rose-pink card with a floral heart wreath inside.',
        ['ByWa-1VB_iO2J2sTUvkoi2VQmw7D5lcIyQEtvM0_1.jpg', 'ByWa-1VB_iO2J2sTUvkoi2VQmw7D5lcIyQEtvM0_2.jpg', 'ByWa-1VB_iO2J2sTUvkoi2VQmw7D5lcIyQEtvM0_3.jpg'],
    ),
    (
        'meow-and-furever-cat-wedding-card-pink',
        'Meow & Furever Cat Wedding Card (Pink)',
        'cat000000000007',
        5.50,
        0.0,
        'Adorable cat couple framed in a floral wreath with "meow & furever" calligraphy on bright pink cardstock.',
        ['CF8iiOSBE_Z-zKotuOFkMavSoJQ7hQ5o4iMoh40.jpg'],
    ),
    (
        'floral-celebration-and-wedding-set',
        'Floral Celebration & Wedding Card Set',
        'cat000000000007',
        6.50,
        0.0,
        'Paired handcrafted floral birthday and illustrated newlywed congratulations cards.',
        ['CLdgTBKBPyC6Q8ZeNTKF8LFZGe1N80gvKn1ylc0.jpg'],
    ),
    (
        'to-the-mr-and-mrs-mahjong-dogs-card',
        'To the Mr & Mrs Mahjong Dogs Card',
        'cat000000000007',
        5.99,
        0.0,
        'Playful Scottish terrier couple playing mahjong under floating hearts with a botanical "to the Mr & Mrs" wreath.',
        ['Cf6g6rIODotVtMrViHu5aGXRugSAPl6mTM33zw0.jpg'],
    ),
    (
        'to-the-mr-and-mrs-toast-couple-card',
        'To the Mr & Mrs Toast Couple Card',
        'cat000000000007',
        5.50,
        0.0,
        'Cute clinking champagne toast slices popping out of a toaster reading "A TOAST TO THE HAPPY COUPLE".',
        ['ChJJz-4OdXya1O9P5bMcBziG7Co17Krh8sjJ1g0.jpg'],
    ),
    (
        'to-the-mr-and-mrs-bears-wedding-card',
        'To the Mr & Mrs Bears Wedding Card',
        'cat000000000007',
        5.50,
        0.0,
        'Sweet bear bride and groom framed in a geometric floral hexagon with a leafy heart wreath.',
        ['CjCCZSiuRn8f90OK3GmYBGqXqW8BCjTLuYsufk0.jpg'],
    ),
    (
        'meow-and-furever-cat-wedding-card-navy',
        'Meow & Furever Cat Wedding Card (Navy)',
        'cat000000000007',
        5.50,
        0.0,
        'Cat bride and groom in a delicate botanical wreath with "meow & furever" script on deep navy cardstock.',
        ['DNPQQ8ANGDMRK3Tn3nKjclkdfhLYuXnk_Vji3g0.jpg'],
    ),
    (
        'congratulations-bear-bride-groom-card',
        'Congratulations Bear Bride & Groom Card',
        'cat000000000007',
        5.50,
        0.0,
        'Pastel pink-bordered wedding card featuring a dressed-up bear couple surrounded by blossoms.',
        ['DORPX_8jQC0IKUBbyiGsL7-NGuAbkzNeJtP1yY0.jpg'],
    ),
    (
        'mr-and-mrs-botanical-heart-wedding-card',
        'Mr & Mrs Botanical Heart Wedding Card',
        'cat000000000007',
        5.50,
        0.0,
        'Minimalist line-art bride and groom silhouette paired with a hand-drawn floral heart wreath.',
        ['DS3HTNrkWyUyhYC5dhIkI5NfNqX8AWScjX5hAk0_1.jpg'],
    ),

    # Anniversary
    (
        'one-year-down-forever-to-go-card',
        'One Year Down Forever to Go Card',
        'cat000000000006',
        5.50,
        0.0,
        'Blush-pink anniversary card reading "One year down, forever to go..." with a breakdown of months, weeks, days, and seconds.',
        ['Bs5cqdPhyEklxMZ51jLoB7DfZv_eRlpLi6Rgak0_1.jpg', 'Bs5cqdPhyEklxMZ51jLoB7DfZv_eRlpLi6Rgak0_2.jpg'],
    ),
    (
        'pooh-balloon-adventure-anniversary-card',
        'Pooh Balloon Adventure Anniversary Card',
        'cat000000000006',
        5.25,
        0.0,
        'Classic Winnie the Pooh floating with a pink balloon and the quote "As soon as I saw you, I knew an adventure was about to happen."',
        ['CvVGUXGu5erqQGEj47ecP9y06awaMBllmSGol80.jpg'],
    ),

    # Love & Romance
    (
        'im-soy-lucky-to-have-you-sushi-card',
        'I\'m Soy Lucky to Have You Sushi Card',
        '108izdo9nabniu0',
        4.99,
        0.0,
        'Cuddling sushi rolls with soy sauce reading "I\'M SOY LUCKY TO HAVE YOU!" on warm cream cardstock.',
        ['C9D--k_uCJv6bG3ssQBIHPQc7hbqH1OocJ6qBU0.jpg'],
    ),
    (
        'pooh-and-piglet-love-quote-card',
        'Pooh & Piglet Love Quote Card',
        '108izdo9nabniu0',
        5.25,
        0.0,
        'Winnie the Pooh and Piglet resting on a log with "Sometimes, the smallest things take up the most room in your heart."',
        ['CXDHeSgOeoHms6hZlKsdvmZ-Tvi8R9VgUG-X040.jpg'],
    ),
    (
        'sending-you-a-big-squeeze-lemons-card',
        'Sending You a Big Squeeze Lemons Card',
        '108izdo9nabniu0',
        4.99,
        0.0,
        'Two smiling lemons hugging on teal-bordered cardstock reading "sending you a big squeeze!".',
        ['Dafbt6-BRz5UssYNVBQnvfE_ZMI1jOEIWVfhvo0.jpg'],
    ),

    # Thank You
    (
        'assorted-thank-you-mini-cards-pack',
        'Assorted Thank You Mini Cards Pack',
        'cat000000000005',
        9.99,
        12.00,
        'Set of colorful mini thank-you cards featuring cheerful stick figures and sweet fruit puns ("berry much", "thanks a bunch", "pear-fect").',
        ['CLyCz06hyHmg8vmQg63PV5YAFUfj-oS9XI8dzA0_1.jpg', 'CLyCz06hyHmg8vmQg63PV5YAFUfj-oS9XI8dzA0_2.jpg'],
    ),
    (
        'golden-floral-thank-you-card',
        'Golden Floral Thank You Card',
        'cat000000000005',
        5.25,
        0.0,
        'Hand-colored pink blossom and leafy foliage framed in warm sunshine-yellow cardstock with "thank you" calligraphy.',
        ['CYCq7nWvL4Fm6j7_Aiv3FCJPA4YedvNTYfFihE0.jpg'],
    ),
    (
        'terracotta-floral-thank-you-card',
        'Terracotta Floral Thank You Card',
        'cat000000000005',
        5.25,
        0.0,
        'Lush hand-drawn pink flower and greenery framed in burnt orange cardstock with bold "thank you!" lettering.',
        ['Dg6LGiXxfj1LIFKL4JUxBNET7ZyKDuhs_UqvYA0.jpg'],
    ),

    # Congratulations
    (
        'you-got-this-dream-job-card',
        'You Got This Dream Job Card',
        'cat000000000008',
        5.50,
        0.0,
        'Lime-green desk doodle card celebrating a "Dream Job!!" with encouraging office illustrations.',
        ['Bzj1ElOhISM3CfEe2Vc7HioxFjgUkeASGm8aWQ0_1.jpg', 'Bzj1ElOhISM3CfEe2Vc7HioxFjgUkeASGm8aWQ0_2.jpg'],
    ),
    (
        'congrats-on-becoming-partner-card',
        'Congrats on Becoming Partner Card',
        'cat000000000008',
        5.50,
        0.0,
        'Playful pun card reading "THIS IS NOT A Minnie CELEBRATION!" on the cover and "CONGRATS ON BECOMING PARTNER!" inside.',
        ['CVtPHWvvSLYKjZreKBeGr_Rb5ZWhBsrpOQHxU80.jpg'],
    ),
    (
        'congrats-on-your-new-roll-sushi-card',
        'Congratulations on Your New Roll Card',
        'cat000000000008',
        4.99,
        0.0,
        'Two smiling sushi rolls with chopsticks wishing "CONGRATULATIONS ON YOUR NEW ROLL" for a new job or promotion.',
        ['CkBA5fGOoBucT1xNJwHH8Iew5ypb8EbI5Ee21k0_3.jpg', 'CkBA5fGOoBucT1xNJwHH8Iew5ypb8EbI5Ee21k0_1.jpg'],
    ),
    (
        'congratulations-bun-in-the-oven-card',
        'Congratulations Bun in the Oven Card',
        'cat000000000008',
        5.25,
        0.0,
        'Sweet smiling oven baking a little muffin reading "Congratulations on your bun in the oven!".',
        ['Crrl-WKOSv9f9665E3XrnBsDjc6ygteB-4NxAE0.jpg'],
    ),
    (
        'little-toast-to-your-new-job-card',
        'Little Toast to Your New Job Card',
        'cat000000000008',
        5.25,
        0.0,
        'Smiling slice of toast raising a champagne flute reading "HERE\'S A little toast TO YOUR new job".',
        ['DEDY8lAvHelZ_5LeS3My7gpjx3JYQQbhlse1lQ0_1.jpg'],
    ),
    (
        'mt-fuji-sunrise-congratulations-card',
        'Mt. Fuji Sunrise Congratulations Card',
        'cat000000000008',
        5.50,
        0.0,
        'Hand-colored Mt. Fuji and torii gate at sunrise with "congratulations" script on yellow-bordered cardstock.',
        ['DEDY8lAvHelZ_5LeS3My7gpjx3JYQQbhlse1lQ0_2.jpg'],
    ),
    (
        'congratulations-little-bundle-of-joy-card',
        'Congratulations Bun-dle of Joy Card',
        'cat000000000008',
        5.50,
        0.0,
        'Cute bao bun baby card reading "Congratulations ON YOUR LITTLE BUN-DLE OF JOY" with adorable baby laundry inside.',
        ['DenXL3zDaet1_rkysarAK1xgu96N6aajMHksjU0_1.jpg', 'DenXL3zDaet1_rkysarAK1xgu96N6aajMHksjU0_2.jpg'],
    ),
    (
        'happy-retirement-illustrated-card',
        'Happy Retirement Illustrated Card',
        'cat000000000008',
        5.50,
        0.0,
        'Relaxing retirement doodles—grilling, painting, gardening, and lounging—around "happy retirement" lettering.',
        ['Dg6LUuDRFg8xuTKjW8UGZw_JqeuqPuxHLYunic0.jpg'],
    ),

    # Farewell & Miss You
    (
        'owl-miss-you-branch-card',
        'Owl Miss You Branch Card',
        'cat000000000009',
        4.99,
        0.0,
        'Hand-drawn owl perched on a leafy branch on hot-pink cardstock reading "OWL MISS YOU".',
        ['B06S_-oBo0dOUeG2eLoEEHWN5gzGBLUvNCaJXk0.jpg'],
    ),
    (
        'wine-about-you-leaving-farewell-card',
        'Wine About You Leaving Farewell Card',
        'cat000000000009',
        5.50,
        0.0,
        'Witty wine glass cover ("I\'m trying not to WINE about you leaving, but it\'s hard.") with a mountain "Let new adventures begin" interior.',
        ['B3hldvHhSl9A14cawDF-ma9SHhvk5tC2PT_oCg0_1.jpg', 'B3hldvHhSl9A14cawDF-ma9SHhvk5tC2PT_oCg0_2.jpg'],
    ),
    (
        'sad-to-sea-you-leave-farewell-card',
        'Sad to Sea You Leave Farewell Card',
        'cat000000000009',
        5.25,
        0.0,
        'Adorable sea creatures—turtle, octopus, jellyfish, and fish—saying "WE\'RE SAD TO SEA YOU LEAVE".',
        ['B5wwaSkhisIqjDKWqUFw56HHy09Ypm5sr820bQ0_1.jpg', 'B5wwaSkhisIqjDKWqUFw56HHy09Ypm5sr820bQ0_2.jpg'],
    ),
    (
        'cant-bear-to-see-you-go-card',
        'Can\'t Bear to See You Go Card',
        'cat000000000009',
        5.25,
        0.0,
        'Three cute bears watching a friend float away in a rainbow hot air balloon: "we can\'t bear to see you go...".',
        ['B9Hh3u-B6qxyOLuuPD8R_GFZ4VQVpgLUkXPUVQ0.jpg'],
    ),
    (
        'gonna-be-ruff-without-you-card',
        'It\'s Gonna Be Ruff Without You Card',
        'cat000000000009',
        4.99,
        0.0,
        'Scruffy terrier pup on sky-blue cardstock reading "it\'s gonna be RUFF without you...".',
        ['CILkgAKhzy0kSQHymVtplBwNPgSvShs7Elgc0s0.jpg'],
    ),
    (
        'honey-donut-forget-us-farewell-card',
        'Honey & Do-Nut Forget Us Farewell Card',
        'cat000000000009',
        5.50,
        0.0,
        'Sweet honey jar cover ("You are the kind of person who makes things sweeter") with dancing donuts inside: "DO-NUT FORGET US!!".',
        ['DbtmCVLIJMnlBkF-TwEGJ95rJ9fn34QREMf4tQ0_1.jpg', 'DbtmCVLIJMnlBkF-TwEGJ95rJ9fn34QREMf4tQ0_2.jpg'],
    ),

    # Holidays
    (
        'winter-snowmen-bears-holiday-set',
        'Winter Snowmen & Bears Holiday Card Set',
        'cat000000000010',
        11.99,
        14.00,
        'Assortment of five handcrafted winter holiday cards featuring snow globes, snowmen, and cozy polar bears.',
        ['B6b3ExCB4PgA-yIF43AXRjqjWAjDZEiuxk4Lwk0.jpg'],
    ),
    (
        'gingerbread-ho-ho-ho-holiday-pack',
        'Gingerbread Ho Ho Ho Holiday Card Pack',
        'cat000000000010',
        12.99,
        15.00,
        'Festive bulk pack of handcrafted gingerbread cookie holiday cards with colorful borders.',
        ['C1nxKNwuYKVpr6jFWjXWI43DWBwFuQxlLWD4mo0.jpg'],
    ),
    (
        'handcrafted-holiday-cards-assortment',
        'Handcrafted Holiday Cards Assortment',
        'cat000000000010',
        14.99,
        0.0,
        'Curated collection of seasonal winter and Christmas greeting cards with ornaments, trees, and festive animals.',
        ['CJVZtu9ha6Gov9xjVGTERJdXLrEd14pik7SqCc0.jpg'],
    ),

    # Encouragement
    (
        'autumn-leaf-and-birds-sketch-card',
        'Autumn Leaf & Birds Sketch Card',
        'cat000000000011',
        5.50,
        0.0,
        'Expressive graphite pencil sketch of an autumn leaf transforming into a flock of birds in flight.',
        ['-c-zGtJoA-zxDpjT_qr9feOBm7IDAmLM3dglY0.jpg'],
    ),
    (
        'iphone-feel-better-soon-get-well-card',
        'iPhone Feel Better Soon Get Well Card',
        'cat000000000011',
        5.99,
        0.0,
        'Creative smartphone-shaped get-well card filled with colorful handwritten sticky-note messages.',
        ['BmMif__lL7Vp3ckmjJwTlGO5uv-FxqVBAb9gW80_1.jpg', 'BmMif__lL7Vp3ckmjJwTlGO5uv-FxqVBAb9gW80_2.jpg'],
    ),
    (
        'nine-moods-expressive-baby-card',
        'Nine Moods Expressive Baby Card',
        'cat000000000011',
        4.99,
        0.0,
        'Charming 9-panel grid of expressive baby faces on pastel blue cardstock.',
        ['BrrWmvphnrRAcGM8zYR49CHZzY3mVbRUDn8hYs0.jpg'],
    ),
    (
        'were-rooting-for-you-veggies-card',
        'We\'re Rooting for You Veggies Card',
        'cat000000000011',
        4.99,
        0.0,
        'Smiling onion, carrot, and radish buddies cheering "WE\'RE ROOTING FOR YOU!!" on emerald-bordered cardstock.',
        ['CCSVGYJh_4PSWrXbfuz-uds0JCN_1i5QEEx1S00_1.jpg'],
    ),
    (
        'million-little-wishes-dandelion-card',
        'A Million Little Wishes Dandelion Card',
        'cat000000000011',
        5.25,
        0.0,
        'Sweet bunnies and a squirrel blowing dandelion seeds reading "A MILLION LITTLE WISHES TO MY BELOVED FRIEND".',
        ['CEB_dHJBzzDeLDxvfRNaw9vRIAQTmD4TxXTTUY0.jpg'],
    ),
    (
        'hello-baby-bunny-stickers-card',
        'Hello Baby Bunny Stickers Card',
        'cat000000000011',
        5.25,
        0.0,
        'Playful grid of cute bunny badges surrounding a cheerful "hello BABY" medallion.',
        ['CFoO9X9heQFNn1exvbBXl0YktLLPWVvqzBVmaQ0_1.jpg'],
    ),
    (
        'you-are-bun-in-a-million-bao-card',
        'You Are Bun in a Million Bao Card',
        'cat000000000011',
        4.99,
        0.0,
        'Two cozy steamed bao buns in a bamboo steamer reading "YOU ARE BUN IN A MILLION".',
        ['CKkxU7Lhef8wNBcMTKYtLLWqG1_e81_mUVZ0Ls0.jpg'],
    ),
    (
        'sadness-thinking-of-you-sketch-card',
        'Sadness Thinking of You Sketch Card',
        'cat000000000011',
        4.99,
        0.0,
        'Sweet hand-drawn blue-sweater character sketch for a comforting "thinking of you" note.',
        ['CWkILabLX8yUfY3GgFoeK4YESvcCVRFi0fX4MI0_1.jpg'],
    ),
    (
        'potted-succulents-and-houseplants-card',
        'Potted Succulents & Houseplants Card',
        'cat000000000011',
        5.25,
        0.0,
        'Collection of hand-colored potted cacti, succulents, and leafy houseplants on periwinkle cardstock.',
        ['CYIXHQ0t_ocZ5dOCmx06WSiF8clg_N2-psRfNo0.jpg'],
    ),
    (
        'according-to-my-calculations-card',
        'According to My Calculations Card',
        'cat000000000011',
        4.99,
        0.0,
        'Cute mint-green smiling calculator card reading "According to my calculations.." for nerdy encouragement or appreciation.',
        ['DEDWHrQvNVV61NToRiKr3mxuaGn2pJVMLvZmkU0.jpg'],
    ),
]


def main():
    os.makedirs(STORAGE_DIR, exist_ok=True)
    copied = 0

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    for cat in CATEGORIES:
        cur.execute(
            'INSERT OR REPLACE INTO categories (id, name, slug, parent, image) VALUES (?, ?, ?, ?, ?)',
            cat,
        )

    for idx, (slug, name, cat_id, price, compare_at, desc, src_files) in enumerate(CARDS, start=1):
        prod_id = f'card{idx:011d}'
        var_id = f'cvar{idx:011d}'
        sku = f'SKU-CARD-{idx:03d}'
        prod_storage = os.path.join(STORAGE_DIR, prod_id)
        os.makedirs(prod_storage, exist_ok=True)

        image_names = []
        for img_i, src_name in enumerate(src_files, start=1):
            suffix = '' if len(src_files) == 1 else f'-{img_i}'
            dest_name = f'{slug}{suffix}.jpg'
            dest_path = os.path.join(prod_storage, dest_name)

            candidates = [
                os.path.join(SRC_DIR, src_name),
                os.path.join('public', 'cards', dest_name),
                dest_path,
            ]
            src_path = next((p for p in candidates if os.path.exists(p)), None)
            if not src_path:
                raise FileNotFoundError(f'Missing source image for {dest_name}: tried {candidates}')

            if os.path.abspath(src_path) != os.path.abspath(dest_path):
                shutil.copy2(src_path, dest_path)
            copied += 1
            image_names.append(dest_name)

        cur.execute(
            'INSERT OR REPLACE INTO products (id, name, slug, description, status, category, images) VALUES (?, ?, ?, ?, ?, ?, ?)',
            (prod_id, name, slug, desc, 'active', cat_id, json.dumps(image_names)),
        )
        cur.execute(
            'INSERT OR REPLACE INTO product_variants (id, product, price, compare_at_price, stock, sku, attributes, weight) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            (var_id, prod_id, price, compare_at, 25, sku, json.dumps({'Format': 'Single Card'}), 0.1),
        )

    conn.commit()
    conn.close()

    print(f'Seeded {len(CATEGORIES)} categories and {len(CARDS)} cards ({copied} images stored in {STORAGE_DIR}).')


if __name__ == '__main__':
    main()
