'use strict';
// Reconstructed film blocking in metres. Native axes are +X right, +Y up, −Z forward.
// Pose entries hold origin and local-axis directions; no scene or game assets are loaded.
const sphereFilmOrigins={
 Ship_Juni:[[-12969.18,-5091.926,8431.247],[[-0.918243,-0.000368,-0.396016],[-0.000415,1,3.2e-05],[0.396016,0.000194,-0.918243]]],
 Ship_King:[[-12869.9,-5124.049,8580.857],[[-0.729374,-0.280241,-0.624082],[-0.33341,0.942189,-0.033423],[0.59737,0.183697,-0.780644]]],
 Ship_Orillion:[[-12891.63,-5081.432,8540.423],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Cam_5:[[-14641.57,-6751.527,13813.77],[[-0.812954,0,-0.582328],[0.501555,0.508109,-0.700191],[0.295886,-0.861293,-0.413069]]],
 Ship_Von_Claussen:[[-12801.44,-5040.525,8356.817],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 ship_PlayerShip:[[-13036.18,-5158.587,8675.383],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 ship_Playership_Mk_nitial_Pos:[[-13115.5,-5158.587,8833.07],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 ship_Juni_Mk_goto:[[-13129.49,-5130.26,8793.018],[[-0.825468,-0.267363,-0.497111],[-0.158993,0.955177,-0.249714],[0.541594,-0.127094,-0.830977]]],
 ship_Orillion_Mk_goto:[[-13074.81,-5127.43,8823.785],[[-0.82139,0.239662,-0.517571],[0.247034,0.967393,0.055907],[0.514093,-0.081936,-0.853812]]],
 ship_King_Mk_goto:[[-12988.72,-5158.587,8661.035],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 ship_Von_Claussen_Mk_goto:[[-12996.68,-5117.957,8618.944],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Cam_5b:[[-13345.91,-6043.457,11978.93],[[-0.8134,0,-0.581704],[0.467825,0.594317,-0.654162],[0.345717,-0.804231,-0.483418]]],
 ship_Playership_Path_End:[[-13058.93,-5158.587,8720.63],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 ship_Orillion_Path_End:[[-13042.09,-5153.587,8607.879],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 ship_Juni_Path_End:[[-13001.05,-5165.587,8631.456],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 ship_King_Path_End:[[-12988.71,-5158.587,8656.784],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 ship_Von_Claussen_Path_End:[[-13074.99,-5158.587,8623.033],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 Cam_5_Lookat:[[-19632.6,7776.852,20781.46],[[-0.812954,0,-0.582328],[0.501555,0.508109,-0.700191],[0.295886,-0.861293,-0.413069]]],
 Cam_6_Path_Lookat:[[-14504.69,4211.596,7706.475],[[-0.834498,4e-06,-0.551011],[0.206669,0.926997,-0.312992],[0.510784,-0.375068,-0.773578]]],
 Cam_6_Lookat_Monkey:[[-18285.9,9851.363,18735.88],[[-0.814302,0,-0.580441],[0.217908,0.926856,-0.305704],[0.537985,-0.375418,-0.754741]]],
 Cam_6_Path_Main_Shake:[[-12646.45,5026.998,9128.438],[[-0.8238,0,-0.56688],[0.209395,0.929278,-0.304297],[0.526789,-0.369382,-0.765539]]],
 Cam_6_Path_Main:[[-12646.45,5026.998,9128.438],[[-0.8238,0,-0.56688],[0.209395,0.929278,-0.304297],[0.526789,-0.369382,-0.765539]]],
 Cam_6a_Shake:[[-11864.29,5370.215,9726.97],[[-0.814302,0,-0.580441],[0.217908,0.926856,-0.305704],[0.537985,-0.375418,-0.754741]]],
 Cam_2_swing_HJ:[[-13109.25,-5176.198,8770.173],[[0.780475,0,0.625187],[-0.155978,0.968377,0.194721],[-0.605417,-0.24949,0.755794]]],
 Cam_2_Swing_path_HJ:[[-13101.09,-5166.004,8780.572],[[-0.460305,0,0.887761],[0,1,0],[-0.887761,0,-0.460305]]],
 Cam_1_Fizzle_end_HJ:[[-10727.02,-1579.808,7658.543],[[-0.809893,0,-0.586577],[0.103369,0.98435,-0.142722],[0.577397,-0.176223,-0.797219]]],
 Cam_1_Fizzle_HJ:[[-11623.44,-2056.267,7189.874],[[-0.850255,0,-0.526372],[0.101377,0.981278,-0.163755],[0.516517,-0.192595,-0.834336]]],
 Ship_Juni_Path_Start:[[-13036.18,-5158.587,8675.383],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Ship_Juni_Path_Mop:[[-12968.92,-5092.052,8430.603],[[-0.91835,0,-0.395768],[0,1,0],[0.395768,0,-0.91835]]],
 Cam_3_Orillion_HJ:[[-13144.64,-5171.306,8871.702],[[0.64997,0.118489,0.750666],[-0.369158,0.91263,0.175584],[-0.664275,-0.391239,0.636923]]],
 Ship_Orillion_Path_Mop:[[-12891.63,-5081.432,8540.423],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Ship_Orillion_Path_Start:[[-12891.63,-5081.432,8540.423],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Cam_3_Dolly_HJ:[[-13128.58,-5175.326,8886.015],[[0.963145,0.203655,0.175717],[-0.249361,0.92096,0.299419],[-0.10085,-0.332201,0.937802]]],
 ship_Playership_Mk_Fire_at_city:[[-13155.73,-5140.225,8913.049],[[-0.893341,0,-0.44938],[0.120149,0.963595,-0.238848],[0.43302,-0.267365,-0.860819]]],
 Cam_2_Trent_Fire_HJ:[[-13144.64,-5171.306,8871.702],[[-0.062378,0,0.998053],[-0.911658,0.406981,-0.056979],[-0.406189,-0.913436,-0.025387]]],
 Cam_4_Trent_Fires_End_HJ:[[-13137.71,-5162.879,8853.081],[[-0.852426,0.049912,-0.52046],[0.292303,0.870833,-0.395232],[0.433507,-0.489038,-0.75691]]],
 Ship_Playership_Path_Mop:[[-13036.18,-5158.587,8675.383],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Cam_4_Trent_Fires_HJ:[[-13163.43,-5145.967,8845.718],[[-0.974734,0.162662,0.153084],[0.134781,0.974825,-0.177624],[-0.178123,-0.152504,-0.972119]]],
 Cam_6a:[[-11864.29,5370.215,9726.97],[[-0.814302,0,-0.580441],[0.217908,0.926856,-0.305704],[0.537985,-0.375418,-0.754741]]],
 Ship_Playership_Turn180_Path:[[-13155.7,-5139.981,8912.988],[[-0.893341,0,-0.44938],[0.120149,0.963595,-0.238848],[0.43302,-0.267365,-0.860819]]],
 Ship_playership_turn_target:[[-13155.73,-5140.225,8913.049],[[-0.893341,0,-0.44938],[0.120149,0.963595,-0.238848],[0.43302,-0.267365,-0.860819]]],
 ship_Playership_Mk_Reset:[[-13155.73,-5140.225,8913.049],[[-0.893341,0,-0.44938],[0.016978,0.999286,-0.033751],[0.449059,-0.03778,-0.892703]]],
 Cam_7_Turn180_End_HJ:[[-13279.49,-5083.226,8883.646],[[-0.302538,0.121587,0.94535],[0.362622,0.931928,-0.003811],[-0.881462,0.341652,-0.326034]]],
 Ship_King_Path_Mop:[[-12869.9,-5124.049,8580.857],[[-0.729374,-0.280241,-0.624082],[-0.33341,0.942189,-0.033423],[0.59737,0.183697,-0.780644]]],
 Ship_Von_Claussen_Path_Mop:[[-12801.44,-5040.525,8356.817],[[-0.893341,0,-0.44938],[0,1,0],[0.44938,0,-0.893341]]],
 Ship_Juni_MK_Home:[[-13000.78,-5165.587,8630.656],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 Ship_King_MK_Home:[[-12988.43,-5158.337,8655.993],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 Ship_Von_Claussen_MK_Home:[[-13074.72,-5158.303,8622.245],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 Ship_Orillion_MK_Home:[[-13041.82,-5153.587,8607.091],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 Ship_Playership_MK_Home:[[-13035.72,-5158.409,8653.405],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
 Ship_Juni_MK_Turn:[[-13021.83,-5180.912,8698.265],[[0.924972,-0.205932,0.319404],[0.207211,0.977825,0.030373],[-0.318576,0.03809,0.947132]]],
 Ship_King_MK_Turn:[[-12987.28,-5101.511,8681.632],[[-0.713547,-0.095898,-0.694013],[-0.163791,0.985971,0.032161],[0.681192,0.136622,-0.719244]]],
 Ship_Orillion_MK_Turn:[[-13070.88,-5128.119,8709.694],[[0.995044,0,-0.099437],[-0.012071,0.992605,-0.120787],[0.098702,0.121389,0.987686]]],
 Ship_Von_Claussen_MK_Turn:[[-13125.46,-5158.303,8712.612],[[0.817957,0.235707,0.524775],[-0.198388,0.971824,-0.127279],[-0.539989,0,0.841672]]],
 Cam_8_Swoop_Middle_HJ:[[-12974.38,-5208.887,8502.036],[[-0.918813,0,-0.394694],[0.160618,0.913453,-0.373906],[0.360534,-0.406944,-0.839292]]],
 Cam_8_Swoop_End_HJ:[[-12974.38,-5208.887,8502.036],[[-0.840301,0.043195,-0.540396],[0.415005,0.692618,-0.589959],[0.348804,-0.72001,-0.599934]]],
 Cam_8_Swoop_HJ:[[-13129.98,-5143.956,8506.46],[[-0.909559,0,0.415574],[0.035308,0.996384,0.077279],[-0.414072,0.084963,-0.90627]]],
 Cam_4_Trent_Fires_Tiltup_HJ:[[-13153.68,-5147.124,8875.359],[[-0.90289,0,-0.429872],[0.340258,0.611125,-0.714668],[0.262705,-0.791534,-0.551779]]],
 Cam_4_Trent_Fires_Middle_HJ:[[-13159.95,-5140.148,8864.704],[[-0.985591,0.169138,0.001835],[0.167649,0.978241,-0.122224],[-0.022468,-0.120155,-0.992501]]],
 Cam_7_Turn180_HJ:[[-13283.53,-5101.9,8883.508],[[-0.298469,0.10139,0.949018],[0.224528,0.973894,-0.033433],[-0.927633,0.203103,-0.313443]]],
 Cam_9_Home_HJ:[[-12940.47,-5129.285,8391.692],[[-0.927222,0,-0.374513],[-0.091238,0.969871,0.225888],[0.363229,0.243618,-0.899286]]],
 Cam_9_Path_HJ:[[-12981.59,-5158.118,8496.659],[[0.945232,0,0.3264],[0,1,0],[-0.3264,0,0.945232]]],
};

// Local Catmull-Rom controls with oriented knots (quaternions stored as x,y,z,w).
const sphereFilmMotionPaths={
 ship_Playership_Path_End:{points:[[0.001032,0.178223,-71.119995],[0.000791,0,-2165.713135]],orientations:[[0,0,0,1],[0,0,0,1]]},
 ship_Orillion_Path_End:{points:[[0.000767,0,-0.833625],[0.000758,0,-125.705772],[0.00075,0,-250.577927],[0.000741,0,-375.450104],[0.000733,0,-500.322296],[0.000745,0,-625.194458],[0.000716,0,-750.06665],[0.000519,0,-874.939087],[-0.002026,5.928223,-999.818298],[0.000502,0,-1124.68335],[0.000681,0,-1249.555664],[0.000694,0,-1374.427979],[0.000664,0,-1499.300049],[0.000656,0,-1624.172363],[0.000647,0,-1749.044434],[0.000639,0,-1873.916382],[0.00063,0,-1998.788696]],orientations:[[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1]]},
 ship_Juni_Path_End:{points:[[0.000495,0,-0.845901],[0.000634,0,-127.470787],[0.000773,0,-254.095688],[0.000913,0,-380.720612],[0.001052,0,-507.34552],[0.001191,0,-633.970459],[0.00133,0,-760.595398],[-6.541828,0,-889.502747],[0.001609,0,-1013.845154],[0.001748,0,-1140.469971],[0.001887,0,-1267.094849],[0.002026,0,-1393.719849],[0.002165,0,-1520.344727],[0.002304,0,-1646.969482],[0.002444,0,-1773.59436],[0.002583,0,-1900.21936],[0.002722,0,-2026.844238]],orientations:[[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0.018117,0.999836],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1]]},
 ship_King_Path_End:{points:[[-0.00028,0.249512,-0.837793],[-0.000321,0.233918,-126.365158],[-0.000362,0.218323,-251.892517],[-0.000404,0.202728,-377.419891],[-0.000445,0.187134,-502.947327],[-0.000486,0.171539,-628.474731],[-0.000528,0.155945,-754.002197],[-0.002913,4.865234,-879.536621],[-0.00061,0.124756,-1005.056946],[-0.000651,0.109161,-1130.584473],[-0.000693,0.093567,-1256.111694],[-0.000734,0.077972,-1381.639038],[-0.000775,0.062378,-1507.166504],[-0.000816,0.046784,-1632.693726],[-0.000857,0.031189,-1758.221191],[-0.000899,0.015594,-1883.748657],[-0.00094,0,-2009.276001]],orientations:[[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1]]},
 ship_Von_Claussen_Path_End:{points:[[0.000436,0.28418,-0.833551],[0.000551,0.266419,-125.625298],[0.000666,0.248657,-250.416992],[0.00078,0.230896,-375.208771],[0.000895,0.213135,-500.000427],[0.00101,0.195374,-624.792114],[0.001125,0.177613,-749.583801],[0.001239,0.159851,-874.375549],[0.001879,8.427246,-999.16748],[0.001469,0.124329,-1123.958984],[0.001583,0.106568,-1248.750732],[0.001698,0.088806,-1373.542358],[0.001813,0.071045,-1498.334106],[0.001928,0.053284,-1623.126099],[0.002043,0.035523,-1747.917725],[0.002157,0.017761,-1872.709229],[0.002272,0,-1997.501221]],orientations:[[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1],[0,0,0,1]]},
 Cam_6_Path_Lookat:{points:[[-2921.878906,994.479919,-12578.787109],[1633.473267,-566.183716,-13474.508789]],orientations:[[0.000189,-0.016543,0.006695,0.999841],[-0.000108,0.009454,-0.003826,0.999948]]},
 Cam_6_Path_Main_Shake:{points:[[-6.9e-05,2e-06,-0.000142],[4234.404785,-1294.005371,744.474365]],orientations:[[0,0,0,1],[0.002955,0.018348,-0.007356,0.9998]]},
 Cam_6_Path_Main:{points:[[-6.9e-05,2e-06,-0.000142],[4234.404785,-1294.005371,744.474365]],orientations:[[0,0,0,1],[0.002955,0.018348,-0.007356,0.9998]]},
 Cam_2_Swing_path_HJ:{points:[[-4.999742,0,-0.000432],[2e-05,0,-7.3e-05],[4.999837,0,0.000285]],orientations:[[0.097228,0.629096,-0.079737,0.76709],[0.381644,0.002783,-0.001149,0.924305],[0.186841,-0.561635,0.09554,0.800331]]},
 Ship_Juni_Path_Start:{points:[[49.914104,66.534668,248.896851],[33.574768,29.477051,43.531601],[23.408567,0.20166,-160.607849]],orientations:[[0,0.029579,0,0.999562],[-0.025013,-0.010424,-0.048503,0.998455],[0.024215,-0.050535,-0.047041,0.99732]]},
 Ship_Juni_Path_Mop:{points:[[9.6e-05,0,-0.000299],[9.6e-05,0.5,-0.000299]],orientations:[[0,0,0,1],[0,0,0,1]]},
 Ship_Orillion_Path_Mop:{points:[[9.6e-05,0,-0.000299],[9.6e-05,0.5,-0.000299]],orientations:[[0,0,0,1],[0,0,0,1]]},
 Ship_Orillion_Path_Start:{points:[[0.000237,0,-0.000274],[49.121029,-63.499512,-365.241455]],orientations:[[0,0,0,1],[0,-0.048081,0,0.998843]]},
 Ship_Playership_Path_Mop:{points:[[-0.000228,0,-9e-05],[-0.000228,0.5,-9e-05]],orientations:[[0,0,0,1],[0,0,0,1]]},
 Ship_Playership_Turn180_Path:{points:[[0.000446,-0.251622,0.000833],[10.46315,-1.803941,-43.008602],[56.129776,16.753426,-63.103184],[97.815079,40.702412,-35.157608],[125.279411,70.649529,21.582729]],orientations:[[0,0,0,1],[-0.019104,-0.286363,-0.063217,0.955842],[0.509941,-0.576865,-0.09343,0.631235],[-0.496425,0.815107,-0.012582,-0.298338],[-0.679472,0.715386,-0.131672,-0.095933]]},
 Ship_King_Path_Mop:{points:[[0.000189,0,0.000349],[0.000189,0.5,0.000349]],orientations:[[0,0,0,1],[0,0,0,1]]},
 Ship_Von_Claussen_Path_Mop:{points:[[-0.000243,0,0.000373],[-0.000243,0.5,0.000373]],orientations:[[0,0,0,1],[0,0,0,1]]},
 Cam_9_Path_HJ:{points:[[4.606618,28.833008,-112.639473],[124.645493,140.052246,-168.265091]],orientations:[[-0.003153,0.992112,0.122697,0.025492],[-0.112137,0.937043,0.219299,0.247557]]},
};

// Each timing knot gives normalized time, value, incoming slope and outgoing slope.
const sphereFilmCurves=[
 [[0,0.503205,0,0],[0.294872,0.75,0,0],[0.695513,0.246795,0,0],[1,0.50641,0,0]],
 [[0,0,0,0],[1,1,0,0]],
 [[0,0.5,0,0],[0.298077,0.817308,0,0],[0.705128,0.211538,0,0],[1,0.503205,0,0]],
 [[0,0.503205,0,0],[0.288462,0.051282,0,0],[0.701923,0.942308,0,0],[1,0.50641,0,0]],
 [[0,0.50641,0,0],[0.294872,0.823718,0,0],[0.701923,0.214744,0,0],[1,0.503205,0,0]],
 [[0,0.50641,0,0],[0.285256,0.740385,0,0],[0.692308,0.24359,0,0],[1,0.509615,0,0]],
 [[0,0,0,0.111111],[0.326923,0.480769,2.5,3],[0.413462,0.733974,3,1.8],[1,1,0.238095,0]],
 [[0,0,0,3.3],[1,1,0,0]],
 [[0,0,0,2.666667],[1,1,0,0]],
 [[0,0,0,3.333333],[1,1,0,0]],
 [[0,0,0,1.25],[0.548077,0.852564,0.846154,0.944444],[1,1,0,0]],
 [[0,0,0,2.777778],[1,1,0,0]],
 [[0,0,0,0],[0.525641,0.701923,1.5625,1.5],[1,1,0,0]],
 [[0,0,0,0],[0.282051,0.961538,0,0],[1,0,0,0]],
 [[0,0,0,0],[0.314103,1,0,0],[1,0,0,0]],
 [[0,0,0,0],[0.554487,0.935897,0.666667,0.5625],[1,1,0,0]],
 [[0,0,0,1.142857],[1,1,0,0]],
 [[0,0,0,0],[1,1,1.470588,0]],
 [[0,0,0,0],[0.25641,0.61859,1.666667,1.666667],[1,1,0,0]],
 [[0,0,0,0],[1,1,0.913043,0]],
 [[0,0.317308,0,2.363636],[0.064103,0.50641,2.5,-2.111111],[0.141026,0.349359,-2,1.647059],[0.201923,0.525641,1.333333,-1.888889],[0.269231,0.301282,-2.777778,2.066667],[0.323718,0.541667,2,-3.333333],[0.394231,0.323718,-1.538462,4.833333],[0.435897,0.464744,1.777778,-2.1],[0.519231,0.275641,-1.923077,2.625],[0.567308,0.525641,1.769231,-1.833333],[0.657051,0.269231,-2.25,2.75],[0.689103,0.435897,1.642857,-2.7],[0.75,0.272436,-3.666667,1.9],[0.804487,0.516026,2.142857,-2.555556],[0.858974,0.320513,-1.470588,2.3],[0.916667,0.461538,2,-2.25],[1,0.262821,-2,0]],
 [[0,0.298077,0,2.090909],[0.105769,0.698718,2.5,-4.5],[0.176282,0.317308,-2,1.647059],[0.253205,0.602564,1.333333,-1.888889],[0.342949,0.230769,-2.777778,2.066667],[0.426282,0.695513,2,-3.333333],[0.541667,0.211538,-1.538462,4.833333],[0.605769,0.657051,1.769231,-1.833333],[0.740385,0.189103,-2.25,2.75],[0.798077,0.74359,1.642857,-2.7],[0.875,0.195513,-1.470588,2.3],[0.919872,0.61859,2,-4],[1,0.288462,-2.714286,0]],
 [[0,0.317308,0,2.363636],[0.051282,0.714744,2.5,-2.111111],[0.137821,0.179487,-2,1.647059],[0.185897,0.689103,1.333333,-1.888889],[0.275641,0.240385,-2.777778,2.066667],[0.330128,0.717949,2,-3.333333],[0.394231,0.352564,-1.538462,4.833333],[0.451923,0.653846,1.777778,-2.1],[0.522436,0.166667,-1.923077,2.625],[0.583333,0.705128,1.769231,-1.833333],[0.666667,0.214744,-2.25,2.75],[0.701923,0.660256,1.642857,-2.7],[0.766026,0.160256,-3.666667,1.9],[0.823718,0.701923,2.142857,-2.555556],[0.878205,0.208333,-1.470588,2.3],[0.926282,0.625,2,-2.25],[1,0.262821,-2,0]],
 [[0,0,0,0],[1,1,1.142857,0]],
 [[0,0,0,1.944444],[1,1,0,0]],
 [[0,0,0,2.1],[1,1,0,0]],
 [[0,0,0,0],[0.532051,0.807692,0.9375,1.058824],[1,1,0,0]],
 [[0,0,0,2.230769],[1,1,0,0]],
 [[0,0,0,2.6],[1,1,0,0]],
 [[0,0,0,0.35],[0.214744,0.214744,2.333333,2.714286],[0.548077,0.785256,1.461538,1.4],[1,1,0,0]],
 [[0,0,0,0.35],[0.246795,0.269231,2.333333,2.714286],[0.548077,0.785256,1.461538,1.4],[1,1,0,0]],
 [[0,0,0,0.35],[0.25,0.298077,2.333333,2.714286],[0.548077,0.785256,1.461538,1.4],[1,1,0,0]],
 [[0,0,0,0.35],[0.269231,0.330128,2.333333,2.714286],[0.548077,0.785256,1.461538,1.4],[1,1,0,0]],
 [[0,0,0,0.35],[0.272436,0.285256,2.333333,2.714286],[0.548077,0.785256,1.461538,1.4],[1,1,0,0]],
 [[0,0,0,0],[0.365385,0.38141,0,0],[0.689103,0.320513,0,0],[1,0.208333,0,0]],
];
const sphereFilmMoves={
 ship_PlayerShip:[
  {start:0.0,duration:94.718,curve:0,period:5.0,action:'path',target:'Ship_Playership_Path_Mop',position:true,rotate:true}
 ],
 Cam_1_Fizzle_HJ:[
  {start:0.187,duration:5.453,curve:1,action:'move',target:'Cam_1_Fizzle_end_HJ',position:true,rotate:true}
 ],
 Ship_King:[
  {start:4.0,duration:90.0,curve:2,period:4.0,action:'path',target:'Ship_King_Path_Mop',position:true,rotate:true}
 ],
 Ship_Von_Claussen:[
  {start:4.0,duration:91.5,curve:3,period:7.0,action:'path',target:'Ship_Von_Claussen_Path_Mop',position:true,rotate:true}
 ],
 Ship_Orillion:[
  {start:4.434,duration:90.0,curve:4,period:6.0,action:'path',target:'Ship_Orillion_Path_Mop',position:true,rotate:true}
 ],
 Ship_Juni:[
  {start:4.435,duration:90.0,curve:5,period:7.0,action:'path',target:'Ship_Juni_Path_Mop',position:true,rotate:true}
 ],
 Cam_2_swing_HJ:[
  {start:5.421,duration:8.057,curve:6,action:'path',target:'Cam_2_Swing_path_HJ',rotate:true}
 ],
 Ship_Von_Claussen_Path_Mop:[
  {start:5.437,duration:6.937,curve:7,action:'move',target:'ship_Von_Claussen_Mk_goto',position:true,rotate:true},
  {start:60.312,duration:0.0,action:'move',target:'Ship_Von_Claussen_MK_Turn',position:true,rotate:true},
  {start:61.217,duration:4.436,curve:27,action:'move',target:'Ship_Von_Claussen_MK_Home',position:true,rotate:true},
  {start:76.559,duration:26.938,curve:32,action:'path',target:'ship_Von_Claussen_Path_End',position:true,rotate:true}
 ],
 Ship_Playership_Path_Mop:[
  {start:5.5,duration:6.406,curve:8,action:'move',target:'ship_Playership_Mk_nitial_Pos',position:true,rotate:true},
  {start:24.0,duration:5.031,curve:15,action:'move',target:'ship_Playership_Mk_Fire_at_city',position:true,rotate:true},
  {start:55.467,duration:0.0,action:'move',target:'ship_Playership_Mk_Reset',position:true,rotate:true},
  {start:56.937,duration:4.656,curve:1,action:'move',target:'Ship_playership_turn_target',position:true,rotate:true},
  {start:61.592,duration:6.906,curve:28,action:'move',target:'Ship_Playership_MK_Home',position:true,rotate:true},
  {start:75.935,duration:25.062,curve:30,action:'path',target:'ship_Playership_Path_End',position:true,rotate:true}
 ],
 Ship_King_Path_Mop:[
  {start:5.5,duration:10.375,curve:9,action:'move',target:'ship_King_Mk_goto',position:true,rotate:true},
  {start:60.312,duration:0.0,action:'move',target:'Ship_King_MK_Turn',position:true,rotate:true},
  {start:63.058,duration:8.147,curve:1,action:'move',target:'Ship_King_MK_Home',position:true,rotate:true},
  {start:76.75,duration:24.874,curve:33,action:'path',target:'ship_King_Path_End',position:true,rotate:true}
 ],
 Ship_Juni_Path_Mop:[
  {start:5.531,duration:10.281,curve:10,action:'path',target:'Ship_Juni_Path_Start',position:true,rotate:true},
  {start:16.343,duration:5.0,curve:1,action:'move',target:'ship_Juni_Mk_goto',position:true},
  {start:16.343,duration:5.0,curve:13,action:'move',target:'ship_Juni_Mk_goto',rotate:true},
  {start:60.28,duration:0.0,action:'move',target:'Ship_Juni_MK_Turn',position:true,rotate:true},
  {start:61.03,duration:7.942,curve:25,action:'move',target:'Ship_Juni_MK_Home',position:true,rotate:true},
  {start:75.375,duration:29.093,curve:29,action:'path',target:'ship_Juni_Path_End',position:true,rotate:true}
 ],
 Ship_Orillion_Path_Mop:[
  {start:5.531,duration:7.311,curve:11,action:'path',target:'Ship_Orillion_Path_Start',position:true,rotate:true},
  {start:21.25,duration:3.375,curve:1,action:'move',target:'ship_Orillion_Mk_goto',position:true},
  {start:21.25,duration:3.405,curve:14,action:'move',target:'ship_Orillion_Mk_goto',rotate:true},
  {start:60.312,duration:0.0,action:'move',target:'Ship_Orillion_MK_Turn',position:true,rotate:true},
  {start:61.03,duration:6.342,curve:24,action:'move',target:'Ship_Orillion_MK_Home',position:true,rotate:true},
  {start:76.125,duration:25.812,curve:31,action:'path',target:'ship_Orillion_Path_End',position:true,rotate:true}
 ],
 Cam_3_Dolly_HJ:[
  {start:13.088,duration:11.286,curve:12,action:'move',target:'Cam_3_Orillion_HJ',position:true,rotate:true},
  {start:24.375,duration:1.812,curve:1,action:'move',target:'Cam_2_Trent_Fire_HJ',position:true,rotate:true}
 ],
 Cam_4_Trent_Fires_HJ:[
  {start:25.625,duration:3.529,curve:16,action:'move',target:'Cam_4_Trent_Fires_Middle_HJ',position:true,rotate:true},
  {start:29.156,duration:5.214,curve:18,action:'move',target:'Cam_4_Trent_Fires_End_HJ',position:true,rotate:true},
  {start:34.368,duration:3.0,curve:19,action:'move',target:'Cam_4_Trent_Fires_Tiltup_HJ',rotate:true}
 ],
 Cam_5_Lookat:[
  {start:35.5,duration:8.635,curve:20,period:0.1,action:'move',position:[-19638.6,7195.852,20781.46]},
  {start:38.652,duration:5.467,curve:21,period:0.1,action:'move',position:[-19732.61,7700.852,20781.46]}
 ],
 Cam_5:[
  {start:35.5,duration:8.635,action:'look',target:'Cam_5_Lookat'},
  {start:35.5,duration:8.635,action:'move',target:'Cam_5b',position:true}
 ],
 Cam_6a_Shake:[
  {start:42.555,duration:15.628,action:'look',target:'Cam_6_Lookat_Monkey'},
  {start:42.555,duration:15.628,action:'path',target:'Cam_6_Path_Main_Shake',position:true}
 ],
 Cam_6a:[
  {start:42.555,duration:15.628,action:'path',target:'Cam_6_Path_Main',position:true},
  {start:42.555,duration:15.628,action:'look',target:'Cam_6_Lookat_Monkey'}
 ],
 Cam_6_Path_Main_Shake:[
  {start:42.555,duration:15.628,curve:20,period:0.1,action:'move',position:[-12626.45,5015,9128.438]}
 ],
 Cam_6_Path_Lookat:[
  {start:42.555,duration:15.628,curve:22,period:0.1,action:'move',position:[-14404.69,4071.596,7706.475]}
 ],
 Cam_6_Lookat_Monkey:[
  {start:42.555,duration:15.628,action:'path',target:'Cam_6_Path_Lookat',position:true}
 ],
 Ship_playership_turn_target:[
  {start:56.937,duration:4.656,curve:23,action:'path',target:'Ship_Playership_Turn180_Path',position:true,rotate:true}
 ],
 Cam_7_Turn180_HJ:[
  {start:57.166,duration:4.203,curve:1,action:'move',target:'Cam_7_Turn180_End_HJ',position:true,rotate:true}
 ],
 Cam_8_Swoop_HJ:[
  {start:61.073,duration:13.581,curve:26,action:'move',target:'Cam_8_Swoop_Middle_HJ',position:true,rotate:true},
  {start:74.652,duration:7.032,curve:26,action:'move',target:'Cam_8_Swoop_End_HJ',position:true,rotate:true}
 ],
 Cam_9_Path_HJ:[
  {start:78.432,duration:15.0,action:'attach',target:'ship_PlayerShip',position:true,rotate:true}
 ],
 Cam_9_Home_HJ:[
  {start:78.682,duration:8.5,curve:1,action:'path',target:'Cam_9_Path_HJ',position:true,rotate:true}
 ],
 ship_King_Path_End:[
  {start:82.805,duration:8.0,curve:34,action:'move',position:[-12988.71,-5125.587,8656.784]}
 ],
};
const sphereFilmShots=[
 {start:0.0,name:'Cam_1_Fizzle_HJ',hfov:25.0,near:0.9,far:35000.0,zoom:{start:0.187,duration:5.453,curve:1,to:20.0}},
 {start:5.5,name:'Cam_2_swing_HJ',hfov:22.0,near:10.0,far:20000.0},
 {start:13.312,name:'Cam_3_Dolly_HJ',hfov:20.0,near:5.0,far:20000.0},
 {start:25.937,name:'Cam_4_Trent_Fires_HJ',hfov:22.0,near:10.0,far:25000.0,zoom:{start:29.156,duration:5.214,curve:17,to:16.0}},
 {start:36.0,name:'Cam_5',hfov:35.0,near:5500.001,far:35000.0},
 {start:44.034,name:'Cam_6a_Shake',hfov:35.0,near:20.0,far:20000.0,zoom:{start:42.612,duration:15.569,curve:1,to:45.0}},
 {start:57.25,name:'Cam_7_Turn180_HJ',hfov:20.0,near:5.0,far:20000.0},
 {start:61.216,name:'Cam_8_Swoop_HJ',hfov:20.0,near:10.0,far:30000.0,zoom:{start:74.653,duration:7.032,curve:26,to:35.0}},
 {start:79.166,name:'Cam_9_Home_HJ',hfov:25.0,near:10.0,far:20000.0},
];
const sphereFilmAllies={rook:'ship_PlayerShip',kade:'Ship_Juni',ward:'Ship_King',orrel:'Ship_Orillion',otto:'Ship_Von_Claussen'};

// Free-form Hermite knots use slopes per unit of normalized scene time.
function sphereFilmCurve(knots,fraction){
 const last=knots.length-1;
 if(fraction<=knots[0][0])return knots[0][1];
 if(fraction>=knots[last][0])return knots[last][1];
 let i=0;
 while(knots[i+1][0]<fraction)i++;
 const a=knots[i],b=knots[i+1],span=b[0]-a[0],u=(fraction-a[0])/span,v=1-u;
 return v*v*((1+2*u)*a[1]+u*span*a[3])+u*u*((3-2*u)*b[1]-v*span*b[2]);
}

function sphereFilmProgress(move,time){
 if(!move.duration)return 1;
 const elapsed=clamp(time-move.start,0,move.duration);
 const u=move.period?(elapsed%move.period)/move.period:elapsed/move.duration;
 return move.curve===undefined?u:sphereFilmCurve(sphereFilmCurves[move.curve],u);
}

function sphereFilmCubic(points,i,u){
 const a=points[Math.max(i-1,0)],b=points[i],c=points[i+1],d=points[Math.min(i+2,points.length-1)];
 return b.map((x,j)=>x+.5*u*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(3*x-3*c[j]+d[j]-a[j]))));
}

// Thorn's OPEN path loader duplicates both endpoints and indexes its Catmull-Rom
// curve by distance, using 16 chords per segment for the distance lookup.
const sphereFilmArcTables=new WeakMap();
function sphereFilmPathLocation(points,fraction){
 let lengths=sphereFilmArcTables.get(points);
 if(!lengths){
  lengths=[0];
  let previous=points[0];
  for(let i=0;i<points.length-1;i++)for(let j=1;j<=16;j++){
   const current=sphereFilmCubic(points,i,j/16);
   lengths.push(lengths[lengths.length-1]+dist(previous,current));
   previous=current;
  }
  sphereFilmArcTables.set(points,lengths);
 }
 const last=lengths.length-1,distance=clamp(fraction,0,1)*lengths[last];
 let low=0,high=last;
 while(high-low>1){
  const middle=(low+high)>>1;
  if(lengths[middle]<distance)low=middle;else high=middle;
 }
 const width=lengths[high]-lengths[low],i=Math.floor(low/16);
 return {i,u:(low%16+(width?(distance-lengths[low])/width:0))/16};
}
function sphereFilmPathPoint(points,fraction){
 if(points.length===1)return points[0].slice();
 const {i,u}=sphereFilmPathLocation(points,fraction);
 return sphereFilmCubic(points,i,u);
}

function sphereFilmSlerp(a,b,t){
 let dot=a.reduce((sum,x,i)=>sum+x*b[i],0);
 if(dot<0){b=b.map(x=>-x);dot=-dot}
 const angle=Math.acos(clamp(dot,-1,1)),sin=Math.sin(angle);
 const s=sin>.00001?Math.sin((1-t)*angle)/sin:1-t,h=sin>.00001?Math.sin(t*angle)/sin:t;
 const q=a.map((x,i)=>s*x+h*b[i]),length=Math.hypot(...q);
 return q.map(x=>x/length);
}
function sphereFilmQuatProduct(a,b){
 const [x,y,z,w]=a,[i,j,k,r]=b;
 return [w*i+x*r+y*k-z*j,w*j-x*k+y*r+z*i,w*k+x*j-y*i+z*r,w*r-x*i-y*j-z*k];
}
function sphereFilmSquadControl(previous,center,next){
 const inverse=[-center[0],-center[1],-center[2],center[3]];
 function log(q){
  const local=sphereFilmQuatProduct(inverse,q),sign=local[3]<0?-1:1;
  const length=Math.hypot(...local.slice(0,3));
  return V.mul(local.slice(0,3),length?Math.atan2(length,sign*local[3])*sign/length:0);
 }
 const v=V.mul(V.add(log(previous),log(next)),-.25),angle=V.len(v);
 return sphereFilmQuatProduct(center,[...V.mul(v,angle?Math.sin(angle)/angle:1),Math.cos(angle)]);
}
const sphereFilmOrientations=new WeakMap();
function sphereFilmPathOrientation(quats,i,u){
 let controls=sphereFilmOrientations.get(quats);
 if(!controls){
  controls=quats.map((q,k)=>sphereFilmSquadControl(quats[Math.max(0,k-1)],q,quats[Math.min(quats.length-1,k+1)]));
  sphereFilmOrientations.set(quats,controls);
 }
 return cameraBasis(sphereFilmSlerp(sphereFilmSlerp(quats[i],quats[i+1],u),
  sphereFilmSlerp(controls[i],controls[i+1],u),2*u*(1-u)));
}
function sphereFilmTransform(b,v){
 return [0,1,2].map(i=>b[0][i]*v[0]+b[1][i]*v[1]+b[2][i]*v[2]);
}

// Read any cue independently at its scene time, including when resuming a save.
// Store starts of interpolations once; animated destinations stay live. The
// look-at runs after evaluating translation so both the eye and aim can move.
const sphereFilmCaptured=new WeakMap();
function sphereFilmPose(name,time,limit=Infinity){
 const original=sphereFilmOrigins[name],moves=sphereFilmMoves[name]||[];
 let pos=original[0],rows=original[1],look=null;
 for(let i=0;i<moves.length&&i<limit;i++){
  const move=moves[i];if(move.start>time)break;
  const at=Math.min(time,move.start+move.duration);
  const target=move.target?sphereFilmPose(move.target,at):null;
  if(move.action==='look'){look=target.pos;continue}
  if(move.action==='attach'){pos=target.pos;rows=target.rows;continue}
  const u=sphereFilmProgress(move,at);
  if(move.action==='path'){
   const track=sphereFilmMotionPaths[move.target],where=sphereFilmPathLocation(track.points,u);
   if(move.position)pos=V.add(target.pos,sphereFilmTransform(target.rows,sphereFilmCubic(track.points,where.i,where.u)));
   if(move.rotate)rows=sphereFilmPathOrientation(track.orientations,where.i,where.u).map(v=>sphereFilmTransform(target.rows,v));
   continue;
  }
  let start=sphereFilmCaptured.get(move);
  if(!start){start=sphereFilmPose(name,move.start,i);sphereFilmCaptured.set(move,start)}
  if(move.position)pos=V.mix(start.pos,target?target.pos:move.position,u);
  if(move.rotate)rows=cameraBasis(sphereFilmSlerp(cameraQuaternion(start.rows),cameraQuaternion(target.rows),u));
 }
 if(look){
  const z=V.unit(V.sub(pos,look)),x=V.unit(V.cross([0,1,0],z));
  rows=[x,V.cross(z,x),z];
 }
 return {pos,rows};
}
function sphereFilmEntityPose(name,time){
 if(!Object.hasOwn(sphereFilmOrigins,name))return null;
 const {pos,rows}=sphereFilmPose(name,clamp(time,0,86.5));
 return {pos:pos.slice(),basis:[V.mul(rows[0],-1),rows[1].slice(),V.mul(rows[2],-1)],nativeBasis:rows.map(v=>v.slice())};
}
function sphereFilmShipPose(role,time){
 return sphereFilmEntityPose(sphereFilmAllies[role],time);
}
function sphereFilmCamera(time,aspect=1.85){
 const t=clamp(time,0,86.5),shot=sphereFilmShots.findLast(s=>s.start<=t);
 const {pos,rows}=sphereFilmPose(shot.name,t);
 // The room-camera API takes the horizontal HALF angle; SetAspect on its
 // camera component is a no-op. Picture width/height supplies the actual gate.
 const degrees=shot.zoom&&t>=shot.zoom.start?shot.hfov+(shot.zoom.to-shot.hfov)*sphereFilmProgress(shot.zoom,t):shot.hfov;
 const fov=2*Math.atan(Math.tan(degrees*Math.PI/180)/Math.max(.01,aspect));
 // Camera local +X still projects right. Ship meshes instead turn 180° about Y.
 return {eye:pos.slice(),basis:[rows[0].slice(),rows[1].slice(),V.mul(rows[2],-1)],fov,near:shot.near,far:shot.far,shot:shot.name};
}
