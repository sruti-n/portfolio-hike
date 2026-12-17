// Bump this whenever an image is replaced under the same filename, so browsers fetch the new copy
const MEDIA_VERSION = "3";

// Each item supports:
//   description: string, or an array of paragraph strings and {list: [...], ordered: true} lists
//   photos: [{src, caption}]  -- a src ending in .pdf is shown as a document link instead
//   videos: [{src, caption, label?}]  -- url works in place of src; label shows as a badge
//   slides: Google Slides URL, or an array of them (share or embed links);
//           an entry can also be {title, description, url} (src works in place of url)
//   links:  [{label, url, external}]
// Photos and videos share one thumbnail gallery that opens in the lightbox.
// Entries with an empty src/url are skipped, so placeholders can stay until media is ready.
// A section with layout: "split" shows its first photo full height on the left and the rest beside it.
const panelContent = {
    "center": {
        title: "About Me",
        layout: "split",
        items: [
            {
                id: "about-me",
                label: "About Me",
                description: "Hi! My name is Sruti Nallakukkala. I am a current senior at the Princeton International School of Mathematics and Science (PRISMS). As an aspiring human-centered engineer and researcher, I like making things while considering my audience. Currently, I am working on modeling and simulating qubit behaviors using swarm robotics and finishing up a rod puppet. And yes, I am an overthinker, the kind who would be thinking about something philosophical or far-fetched while standing and drinking lemonade. Feel free to say hi through my email or LinkedIn, and maybe even take a gander at my GitHub! Have fun exploring :)",
                photos: [
                    {src: "media/pictures/sruti_with_camera.JPG", caption: "Me with my camera :--)" }
                ],
                videos: [],
                slides: "",
                links: [
                    { label: "GitHub", url: "https://github.com/sruti-n", external: true },
                    { label: "LinkedIn", url: "https://www.linkedin.com/in/srutinallakukkala/", external: true },
                    { label: "Email", url: "mailto:srutinallakukkala@gmail.com", external: false },
                ]
            },
        ]
    },
    "research": {
        title: "Research",
        items: [
            {
                id: "swarm-robotics",
                label: "Bridging the Quantum Gap: A Robotic Modeling System for Visualizing Decoherence and Qubit Behaviors",
                description: "Quantum computing is a rapidly evolving field, yet very few resources exist for quantum education because of existing barriers: advanced course pre-requisites and the slow pace of curriculum innovation, declining interest in STEM subjects. This project uses a physical, tangible robotic swarm simulation and model (modeled based on the Constructionism theory for learning) for students in elementary, middle, and high school to understand fundamental concepts in quantum computing.",
                photos: [
                    {
                        src: "media/pictures/arduino-servo-simulation-bridge.jpg",
                        caption: "My research project at its current stage: an Arduino Romeo connected to a servo, changing position based on the quantum state calculated in Qiskit"
                    },
                    {
                        src: "media/documents/research_poster.pdf",
                        caption: "My research poster, presented during the Summer Research Symposium at the Princeton International School of Mathematics and Science"
                    }
                ],
                videos: [
                    { label: "Milestone 1", url: "https://youtu.be/cT6hQU2sdXk", external: true, caption: "Initial version of the simulation stage of the project. Successfully was able to show that we can create a basic simulation of qubit behaviors using the same logic from the servo-Arduino concept. However, the simulated qubits moved too fast for users to understand the behavior being shown. Entanglement involved rotating around an axis, which was not too accurate." },
                    { label: "Milestone 2", url: "https://youtu.be/sCDE6C86zSA", external: true, caption: "Second version expanded on the initial version by fixing the Measure option on the simulation. In the first version, regardless of the parameter values (e.g., noise rate), the measurement results were the same, even while changing from simulating superposition to entanglement." },
                    { label: "Milestone 3", url: "https://youtu.be/jwUfKTx83E4", external: true, caption: "Third version further refined the simulation by changing the robots from dots to vehicles with two sensors on the back, mimicking the style of Braitenberg Vehicles. Users were able to simulate with one robot and the robot design panel (where the robot's shape can be changed by manually altering the JSON for it) was deployed as a new feature. A design credit line was added to the bottom left side of the simulation." },
                    { label: "Milestone 4", url: "https://youtu.be/1HR20APCuLE", external: true, caption: "Fourth version added robot separation so that robots would not overlap on each other. Worked on improving the probabilistic nature of the simulation by showing the measurement outcome, instead of the probability of getting a 0 or 1 as the result (which is also why in the previous stages, the result after hitting Measure was very similar)." },
                    { label: "Milestone 5", url: "https://youtu.be/oOMwcShijrQ", external: true, caption: "Fifth version now includes a tour mode and a dashed line between the pairs of robots, to show that they are entangled. Included a 'Running Quantum Circuit' panel to show users that the simulation is actively running. Tested the idea of including wheels for the robots in the simulation, in order to make their shape, and the simulation, more intuitive." },
                    { label: "Milestone 6", url: "https://youtu.be/RpZjhpoyo7s", external: true, caption: "Sixth version now includes improvements to the tour mode and the separation forces between robots." }
                ],
                slides: "",
                links: [
                    { label: "Feel free to read my research paper :)", url: "media/documents/research-paper.pdf", external: false },
                    { label: "Feel free to view the code on GitHub :)", url: "https://github.com/sruti-n/quantum_swarm_sim", external: true }
                ]
            },
            {
                id: "dni-internship",
                label: "Internship at the A.J. Drexel Nanomaterials Institute",
                description: "At my internship at the A.J. Drexel Nanomaterials Institute, I was part of a self-healing wound patch project. There, I created interdigitated electrodes to stimulate the skin for healing. Band-aids can treat minor wounds. But with this patch, we can go directly into the wounded area, instead of staying on its surface. The electrodes’ conductivity leverages the skin’s electric field to accelerate healing while the collagen nanofibers help the patch to stick onto users’ skin. Analyzing the properties of the materials used in the patch helped us understand how well the patch could stick to the skin, without causing side effects. Feel free to check out my presentations below :)",
                photos: [
                    { src: "media/pictures/drexel_one.jpeg", caption: "A smiley face I made while painting MXene ink onto paper." },
                    { src: "media/pictures/drexel_two.jpeg", caption: "Curing the mask to screen- and ink-paint the AgCl (Silver chloride) and MXene ink onto the collagen nanofibers to make the interdigitated electrodes." },
                    { src: "media/pictures/drexel_three.jpeg", caption: "Screen painting the AgCl (Silver chloride) and MXene ink onto the collagen nanofibers to make the interdigitated electrodes." },
                    { src: "media/pictures/drexel_four.jpeg", caption: "My last day donning the lab coat, glasses, and gloves as a summer lab intern at DNI. " }
                ],
                videos: [],
                slides: [
                    {
                        title: "Introduction Presentation",
                        description: "This is my introduction presentation from my internship at the A.J. Drexel Nanomaterials Institute, which talks about my hobbies and interests in Materials Science and Engineering.", 
                        url: "https://docs.google.com/presentation/d/1a9DsQiINpQZEikiHRV9YscrlV6G-BKkvOGpGjKRs6Mg/edit?usp=sharing"
                    },
                    {
                        title: "Exit Presentation",
                        description: "This is my exit presentation from my internship at the A.J. Drexel Nanomaterials Institute, which provides the context, experimental procedure, and conclusions from my research work here.", 
                        url: "https://docs.google.com/presentation/d/1gxgaGWeh1prvgFTY0hpXbbOTOVOzr-lNIrVQSm5O_-g/edit?usp=sharing"
                    }
                ],
                links: []
            },
        ]
    },
    "engineering": {
        title: "Engineering",
        items: [
            {
                id: "sumo",
                label: "Sumo Robot",
                description: [
                    "Following the Unified Sumo Robot Rules, you will be designing and constructing a Sumo robot. This competition consists of two robots fighting face to face in the sumo ring (Dohyo). The goal is to push your opponent out of the ring via remote control. Each match consists of 3 rounds lasting no more than 3 minutes each. Points are given to each robot for successfully pushing their opponent to touch the outside of the dohyo. The robot with the most points by the end of the match wins. If no points are awarded by the end, an additional round may be added.",
                    "Because the first prototype of my sumo robot wasn't successful through how the spur gear (the gear connected to the motor) was designed to be on the rack, I redesigned the sumo robot with my friend to create my second prototype to address this issue.",
                    "The robot must fit within a 15cm x 15cm square at the start of the contest and weigh no more than 500g.",
                    "The materials we were given are 1 12” x 12” x ⅛” Plywood sheet, 3D printed PLA plastic, 1 ESP8266 with motor shield, 2 DC gear motors, 2 micro servos, 3mm hardware (nuts, bolts, washers, etc.), wood glue, super glue, hot glue, rubber bands, and rubber o-rings.",
                    "The requirements for the robot are as follows:",
                    {
                        ordered: true,
                        list: [
                            "Weapons, projectiles, and jamming devices are not allowed.",
                            "Parts that can damage or alter the dohyo are not allowed.",
                            "Vacuum or suction devices designed to increase downforce are not allowed.",
                            "Sharp edges or blades are not allowed.",
                            "Robots can only be driven by the supplied motors and powered by the supplied battery. No external electronic components are permitted.",
                            "No flipping devices. This is a pushing competition. Seriously.",
                            "The robot must use gears to connect the motor to the wheels.",
                            "The robot must use at least one (maximum 2) micro servos and some mechanism beyond direct drive or a spur gear to achieve an additional range of motion.",
                            "The round will be forfeited if your robot does not move for more than 15 seconds."
                        ]
                    }
                ],
                photos: [
                    { src: "media/pictures/sumo_robot_prelim_drawings_page-0001.jpg", caption: "This is the first design concept I had for my sumo robot." },
                    { src: "media/pictures/sumo_robot_prelim_drawings_page-0002.jpg", caption: "This is the second part of the first design concept I had for my sumo robot." },
                    { src: "media/pictures/sumo_robot_prelim_drawings_page-0003.jpg", caption: "This is the second design concept I had for my sumo robot." },
                    { src: "media/pictures/sumo_robot_prelim_drawings_page-0004.jpg", caption: "This is the third design concept I had for my sumo robot." },
                    { src: "media/pictures/sumo_robot_concept_1.1.png", caption: "This is an isometric 3D CAD view from the first prototype of my sumo robot." },
                    { src: "media/pictures/sumo_robot_concept_1.2.png", caption: "This is a top 3D CAD view from the first prototype of my sumo robot." },
                    { src: "media/pictures/sumo_robot_concept_2.1.png", caption: "This is an isometric 3D CAD view from the second prototype of my sumo robot." },
                    { src: "media/pictures/sumo_robot_concept_2.2.png", caption: "This is a top 3D CAD view from the second prototype of my sumo robot." },
                    { src: "media/pictures/sumo_robot_concept_2.3.png", caption: "This is an isometric real-world view from the second prototype of my sumo robot." },
                    { src: "media/pictures/sumo_robot_concept_2.4.png", caption: "This is a top-down real-world view from the second prototype of my sumo robot." }
                ],
                videos: [
                    { src: "", caption: "" },
                ],
                slides: "https://docs.google.com/presentation/d/1fmc2LF-j0oeb23ohEClU67sUlkmneHOrZKKcGZx6P4M/edit?usp=sharing",
                links: []
            },
            {
                id: "windturbine",
                label: "Wind Turbine",
                description: [
                    "Wind power is widely believed to be one of the best alternative energy sources due to its low relative cost, low impact on the surrounding environment, and high energy potential. This lab will focus on the design and construction of an efficient wind turbine capable of generating usable electricity from a low-speed wind source. During this design project you will produce a series of preliminary designs, a 3D CAD model of your final design, blueprints and a functional prototype.",
                    "For this project, I was able to use 1 DC Motor, 1 12” x 12” Plywood sheet, 1 12” x 3/16” (5mm) Bamboo rod, 1 18” x 24” sheet of tissue paper, 4 ¼” x ⅛” x 36” Balsa strips, and 1 Arduino with necessary power measurement electronics.",
                    "The restrictions for this project are that the total blade diameter must not exceed 400mm (15.75”) and I may use 3D printed parts, but I cannot 3D print my blades."
                ],
                photos: [
                    { src: "media/documents/wind_turbine_analysis.pdf", caption: "My Wind Turbine Project Analysis Write-Up, detailing the design, testing, and results of my wind turbine project." },
                    { src: "media/pictures/wind_turbine_1.1.png", caption: "This is a 3D CAD view of my wind turbine's airfoils." },
                    { src: "media/pictures/wind_turbine_1.2.jpg", caption: "This is a real-world view of my wind turbine outside." },
                    { src: "media/pictures/wind_turbine_1.4.png", caption: "This is a 2D CAD model of my wind turbine's airfoils." },
                    { src: "media/pictures/wind_turbine_1.5.png", caption: "This is a 2D CAD model of the airfoils tested in the wind tunnel." },

                ],
                videos: [
                    { src: "https://youtube.com/shorts/B11hwwM0SpU", caption: "A video of my wind turbine in action outside." }
                ],
                slides: "",
                links: []
            },
            {
                id: "eggdrop",
                label: "Egg Drop Capsule",
                description: [
                    "Entry, descent, and landing is one of the most difficult challenges to overcome in the space industry. To be able to survive entering a planet’s atmosphere and not burn up, decelerate to a safe velocity and not break apart, and safely impact the surface is an immense challenge. In order to replicate some of this challenge in the classroom, you will be designing a capsule that can free-fall 5m while not damaging the payload. You will also be collecting performance data including attitude during descent and stress distribution during impact.",
                    "The materials I was able to use are 1 12” x 12” x ⅛” Plywood sheet, 3D printed plastic, cardstock/chipboard, 3mm nuts, bolts and washers, and glue (wood, super, hot).",
                    "The restrictions for this project are as follows:",
                    {
                        ordered: true,
                        list: [
                            "You may only use the materials provided by the instructor.",
                            "Your design must be made out of no more than 50% 3D printed parts.",
                            "Your capsule must free-fall and cannot be attached to any other structure.",
                            "You cannot use a parachute.",
                            "The entire capsule must fit in a 10cm (D) x 25cm (H) cylinder.",
                            "The total weight of the capsule and payload must not exceed 500 grams.",
                            "Your capsule must be able to have the payload removed without damage to the structure.",
                            "Your capsule must land in the designated landing zone.",
                            "Materials cannot be used in excess to provide protection to the egg."
                        ]
                    }
                ],
                photos: [
                    { src: "media/pictures/descent_and_landing_prelim_drawings_page-0001.jpg", caption: "This is the first design concept I had for my egg drop capsule." },
                    { src: "media/pictures/descent_and_landing_prelim_drawings_page-0002.jpg", caption: "This is the second design concept I had for my egg drop capsule." },
                    { src: "media/pictures/descent_and_landing_prelim_drawings_page-0003.jpg", caption: "This is the third design concept I had for my egg drop capsule." },
                    { src: "media/pictures/descent_and_landing_1.1.png", caption: "This is a 3D CAD view of the first prototype of my egg drop capsule." },
                    { src: "media/pictures/descent_and_landing_1.2.png", caption: "This is a 3D CAD view of the second prototype of my egg drop capsule." },
                    { src: "media/pictures/descent_and_landing_1.3.png", caption: "This is a real-world view of the first prototype of my egg drop capsule." },
                    { src: "media/pictures/descent_and_landing_1.4.png", caption: "This is a real-world view of the second prototype of my egg drop capsule." }
                ],
                videos: [
                    {url: "https://youtube.com/shorts/xs8jW51UU94?feature=share", caption: "First drop test of my egg drop capsule."},
                    {url: "https://youtube.com/shorts/9DhAQEcl5OI?feature=share", caption: "Final drop test of my egg drop capsule."}
                ],
                slides: "https://docs.google.com/presentation/d/1gfxvp4P1fmlbsQfAYwIWnPrs3ASfYwcVd79QPH0wILQ/edit?usp=sharing",
                links: []
            },
            {
                id: "end-effector",
                label: "End Effector",
                description: [
                    "Robotic systems play an integral role in modern manufacturing. From human-assisted procedures to fully autonomous operations, industrial robotics rely on one or more controllers, sensors, actuators, and mechanisms to accurately complete work. Your task for this design project is to design a unique end effector for a small 3 degree-of-freedom (DOF) robotic arm that can complete a single task on an assembly line. To accomplish this, you will need to consider the input and output requirements, size constraints, power, control, and error handling.",
                    "The materials used for the end effector include a 3-DOF robotic arm, standard and continuous rotation servos, limit sensors, and unrestricted PiLab (school makerspace) resources.",
                    "The restrictions are that my mechanism should operate continuously without human intervention and I must use a programmed controller to conduct my operation. This includes the implementation of a closed-loop control."
                ],
                photos: [
                    { src: "media/pictures/end_effector_prelim_drawing_0001.jpg", caption: "This is the first design concept I had for my end effector." },
                    { src: "media/pictures/end_effector_prelim_drawing_0002.jpg", caption: "This is the second design concept I had for my end effector." },
                    { src: "media/pictures/end_effector_prelim_drawing_0003.jpg", caption: "This is the third design concept I had for my end effector." },
                    { src: "media/pictures/end_effector_1.1.png", caption: "This is a 3D CAD view of the first prototype of my end effector." },
                    { src: "media/pictures/end_effector_2.1.png", caption: "This is a 3D CAD view of the second prototype of my end effector." },
                    { src: "media/pictures/end_effector_3.1.png", caption: "This is a 3D CAD view of the third prototype of my end effector." },
                    { src: "media/pictures/end_effector_4.1.png", caption: "This is a 3D CAD view of the fourth prototype of my end effector." }
                ],
                videos: [
                    { src: "", caption: "" },
                ],
                slides: "",
                links: []
            },
        ]
    },
    "craft": {
        title: "Craft",
        items: [
            {
                id: "puppetry",
                label: "Rod Puppet",
                description: "A rod puppet I am creating for one of my best friends as part of his birthday and graduation :)",
                photos: [
                    { src: "media/pictures/rod_puppet_1.1.png", caption: "A picture of the unpainted rod puppet's head." },
                    { src: "media/pictures/rod_puppet_2.1.jpeg", caption: "A picture of the rod puppet's uncut torso piece." },
                    { src: "media/pictures/rod_puppet%202.2.jpeg", caption: "A picture of the rod puppet's cut torso piece." }
                ],
                videos: [],
                slides: "",
                links: []
            },
        ]
    },
    "writing": {
        title: "Writing",
        items: [
            {
                id: "medium",
                label: "Medium",
                description: "My collection of self-reflections and personal essays",
                photos: [],
                videos: [],
                slides: "",
                links: [
                    { label: "Feel free to check out my Medium profile :)", url: "https://medium.com/@nallakukkalasruti", external: true }
                ]
            },
            {
                id: "writings",
                label: "Other Writings",
                description: "A few pieces I've written for academia, authentically, on topics that intrigued me.",
                links: [
                    { label: "On Being Tired", url: "media/documents/on-being-tired.pdf", external: false },
                    { label: "Boldness: How sheer determination, grit, and solitude can help us fly miles into the sky?", url: "media/documents/boldness.pdf", external: false },
                    { label: "Wings on the Ground: How can we provide our abandoned airplanes a second chance at life?", url: "media/documents/wings-on-the-ground.pdf", external: false },
                ]
            },
        ]
    },
    "photography": {
        title: "Photography",
        items: [
            {
                id: "manchester-by-the-sea",
                label: "Manchester-by-the-Sea, Massachusetts",
                description: "A few pictures from my trip to the Singing Beach in Manchester-by-the-Sea, Massachusetts. One of the best beaches I've been to in the Northeast region of the US.",
                photos: [
                    { src: "media/pictures/manchester-by-the-sea-four.JPG", caption: "A rock in the middle of the ocean, with birds resting and perching on it. And the calm waves around it. Serene and picturesque." },
                    { src: "media/pictures/manchester-by-the-sea-three.JPG", caption: "A cliff, on the side of the Singing Beach. Just felt nice to photograph."},
                    { src: "media/pictures/manchester-by-the-sea-two.JPG", caption: "Another cliff with the ocean calmly crashing its waves against it. A bird flying away from the cliff."},
                    { src: "media/pictures/manchester-by-the-sea-one.JPG", caption: "A small island, with a lobster boat travelling across the coast."},
                    {src: "media/pictures/manchester-by-the-sea-five.JPG", caption: "Another cliff. The waves are crashing onto the shore."},
                    {src: "media/pictures/manchester-by-the-sea-six.JPG", caption: "Two lobster boats, with the small island in the distance."}
                ]
            },
            {
                id: "stanford",
                label: "Stanford, California",
                description: "A few pictures from my time at Stanford University for Stanford Summer Session.",
                photos: [
                    { src: "media/pictures/stanford_one.jpg", caption: "A fountain at Stanford University. Found it interesting because of the geometry and relaxing ambience near the fountain. And the color contrast between the fountain and the surrounding buildings." },
                    { src: "media/pictures/stanford_two.jpeg", caption: "The purple flowers, against the backdrop of the Stanford campus brick walls. Eye-catching." },
                    { src: "media/pictures/stanford_six.jpeg", caption: "On the trail around Lake Lagunita. The sun was beginning to set, and the way the light reflected on the trees and the ground was awe-striking." },
                    { src: "media/pictures/stanford_nine.jpeg", caption: "A view of the hill overlooking the trail around Lake Lagunita. The sunlight made everything look golden and bright, and made me feel warm and happy."},
                    { src: "media/pictures/stanford_eight.jpeg", caption: "Stanford Theatre, on the inside. I went there with my PWR1D professors and classmates to watch Casablanca (1942). It was the Film Noir Festival. Never saw a theatre like this before, with intricately painted interiors. And the acoustics were amazing." },
                    { src: "media/pictures/stanford_seven.jpeg", caption: "Near the Stanford Dorr School of Sustainability. There was a small hill nearby. Perfect for a quiet read :)"}
                ]
            },
            {
                id: "titusville/lambertville/hopewell-township",
                label: "Titusville/Lambertville/Hopewell Township, New Jersey",
                description: "A few pictures from my hike to the Baldplate Mountain and Strawberry Hill, as well as a tiny trek-and-lunch, with my best friends",
                photos: [
                    { src: "media/pictures/hike_one.JPG", caption: "The trees as we began our hike onto Baldplate Mountain. Just liked how they were almost bunched together." },
                    { src: "media/pictures/hike_two.JPG", caption: "A close-up of flowers! They looked so delicate and their color contrasted nicely with the nearby grass." },
                    { src: "media/pictures/hike_three.JPG", caption: "A scenic pond along the trail. Peaceful, uninterrupted. And it was raining while I was there, so made the hike feel like an adventure." },
                    { src: "media/pictures/hike_four.JPG", caption: "A view of the bridge, Delaware and Raritan Canal, and the nearby Lambertville/New Hope area." },
                    { src: "media/pictures/hike_five.JPG", caption: "Another flower! The color popped against the green of the leaves underneath :)" },
                    { src: "media/pictures/hike_six.JPG", caption: "On the bridge between Lambertville, NJ and New Hope, PA. I liked how the canal felt soothing, in contrast to the nearby hustle from the cars and tourists." },
                ]
            },
            {
                id: "cambridge/boston/medford",
                label: "Cambridge/Boston/Medford, Massachusetts",
                description: "A few pictures from my trip to Cambridge/Boston/Medford, Massachusetts",
                photos: [
                    { src: "media/pictures/mass_1.jpeg", caption: "Fall colors in North Salem!" },
                    { src: "media/pictures/mass_2.jpeg", caption: "An overlook of the Charles River, from the Harvard Bridge." },
                    { src: "media/pictures/mass_3.jpeg", caption: "A panoramic view of the skyline of Boston." },
                    { src: "media/pictures/mass_4.jpeg", caption: "A tree branching outwards in Medford, Massachusetts. Found it interesting how wide it spanned." }
                ]
            },
            {
                id: "atlanta",
                label: "Atlanta, Georgia",
                description: "A few pictures from my trip to Atlanta, Georgia",
                photos: [
                    { src: "media/pictures/atlanta_one.jpeg", caption: "A view of the trees surrounding the Chattahoochee River." },
                    { src: "media/pictures/atlanta_two.jpeg", caption: "A view of the calmly roaring waters of the Chattahoochee River. The sound of the water flow made me feel relaxed." },
                    { src: "media/pictures/atlanta_three.jpeg", caption: "On a trail around Sumner Lake, enjoying the sunset." },
                    { src: "media/pictures/atlanta_four.jpeg", caption: "A view of the sunset over Sumner Lake. I liked the gradient of colors in the sky, as well as the reflection on the water." }
                ]
            },
            {
                id: "seattle",
                label: "Seattle, Washington",
                description: "A few pictures from my trip to Seattle, Washington",
                photos: [
                    { src: "media/pictures/seattle_one.jpeg", caption: "A view of a waterfall in Orcas Island." },
                    { src: "media/pictures/seattle_two.jpeg", caption: "A canopy of trees during my hike on Mount Constitution." },
                    { src: "media/pictures/seattle_three.jpeg", caption: "A view of a waterfall and the surrounding trees and logs in Orcas Island." },
                    { src: "media/pictures/seattle_four.jpeg", caption: "A view of moss growing on a tree on Mount Constitution." }
                ]
            },

        ]
    },
    "kuchipudi": {
        title: "Kuchipudi",
        items: [
            {
                id: "ramayana-sabdham",
                label: "Ramayana Sabdham",
                description: "Ramayana Sabdham is the story of the Ramayana in a dance format set to ragam Mohana and talam Chaturasra Jaathi Triputa Talam (Adi). The lyrics are composed by Kasinatha Kavi and the item is choreographed by Padma Bhushan Dr. Vempati Chinna Satyam. ",
                photos: [],
                videos: [
                    { url: "https://youtu.be/19LzYMAjszs", caption: "A video of Ramayana Sabdham I performed at the Austin Hindu Temple (AHT)." },
                ],
                slides: "",
                links: []
            },
            {
                id: "dasavatara-sabdham",
                label: "Dasavatara Sabdham",
                description: "Dasavatara Sabdham is the story of the ten avataras of Lord Vishnu and their significance, according to Hindu mythology, set to ragam Kalyani and talam Tisra Jaathi Triputa Talam (Adi). The Veda Nuddarathe Slokam is composed by the poet Sri. Jayadeva while the rest is composed by Siddhabattula Rangadasu. The item is choreographed by Padma Bhushan Dr. Vempati Chinna Satyam. ",
                photos: [],
                videos: [
                    {url: "https://youtu.be/QZ8zpla0UxM", caption: "A video of a shortened version of Dasavatara Sabdham I performed at the Austin Hindu Temple (AHT)."}
                ],
                slides: "",
                links: []
            },
        ]
    },
};
