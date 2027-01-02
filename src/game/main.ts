// The game page: creates the modules and connects them (#177). What each does is in its own file; the sections below
// say where.
import * as THREE from 'three';
import { mount } from 'svelte';
import { DebugOverlay } from './presentation/debug-overlay';
import { cameraMoved, FilmGrain, HIGH_CONTRAST_QUERY } from './presentation/iso800-grain';
import { AdoptHearts } from './render/adopt-heart';
import { FighterMarks } from './render/fighter-marks';
import { HomingLock } from './render/homing-lock';
import { LockKind, type LockTarget } from './sim/lock-mark';
import type { GunShot } from './sim/toy-guns';
import { ArenaObstacleMeshes } from './render/arena-obstacles';
import { ArenaRack } from './render/arena-rack';
import { ArenaGuns } from './render/arena-guns';
import { TrainingRoom } from './render/training-room';
import { ArenaPlate } from './arena-plate';
import { INTERACTION_RANK } from './interactions';
import { CatWandMeshes } from './render/cat-wand';
import { steerWand, WAND_STRING_POINTS } from './cat-wand';
import { CatMeshes } from './render/cat-meshes';
import { InstancedCrowd } from './render/instanced-crowd';
import { PedestrianMeshes } from './render/pedestrian-meshes';
import { BOX_PERSON, SWIMMER } from './render/person-body';
import { BatherMeshes } from './render/bather-meshes';
import { BATHERS_MAX } from './bathers';
// imported, not import()ed behind its gate: the player's model is built as the page starts, before anything is drawn
import { connyParts } from './render/conny-body';
import { lillebrorParts } from './render/lillebror-body';
import { buildGunsAhead, GunBoxes, GunsInHand } from './render/gun-models';
import { startGunPreview } from './render/gun-preview';
import { WeaponIcons } from './render/weapon-icons';
import { GunView } from './render/gun-view';
import { WeaponTable } from './render/weapon-table';
import { GunBenchView } from './render/gun-bench';
import { GunBenchStand } from './gun-bench-stand';
import { kaparenParts, tystaToraInHand, tystaToraInView } from './render/kaparen-body';
import type { GunBuild } from './sim/gun-builds';
import { WEAPONS, WeaponId } from './sim/shots';
import { AmmoId } from './sim/ammo';
import { startOnCanvas, type WebGPUStart } from './render/webgpu-renderer';
import { screenInk } from './render/ink-pass';
import { FilmGrade } from './render/film-grade';
import { filmLookOf } from './sim/film-grade';
import { forceWebGL2, GPU_PARAM, GpuBackend } from './render/gpu-backend';
import { reloadAfterLoss, searchAfterLoss } from './render/device-loss';
import { Banknotes } from './render/banknotes';
import { DriftFx } from './render/drift-fx';
import { diveSplash } from './render/dive-splash';
import { JetskiSpray } from './render/jetski-spray';
import { PuffPool } from './render/puffs';
import { CIVILIAN_CAR_TYPES, pickVariant, VEHICLES, type VehicleId, vehicleDefinition } from './render/vehicle-registry';
import { VehicleVisuals } from './render/vehicle-visuals';
import { hopIfFitted } from './hop';
import { BodyMotion } from './render/body-motion';
import { CarDamageFx } from './render/car-damage';
import { CarMeshes, type RenderedCar } from './render/car-meshes';
import { CAM_PITCH_MAX_RAD, CAM_PITCH_MIN_RAD, CameraRig, LOOK_PITCH_K, LOOK_YAW_K } from './render/camera-rig';
import { Cockpit } from './render/cockpit';
import { FirstPerson } from './render/first-person';
import data from '../../data/vrigstad.json';
import '../fonts/families';
import '../fonts/signs';
import '../fonts/handwriting';
import { makeRapierDrive, type RapierDrive } from './rapier-drive';
import { tugCar } from './sim/hook';
import { loadRapier, type RapierLabState, startRapierLab } from './rapier-lab';
import { characterLabsAsPicker, LabFlags, type LabId, powersLabAsWear, replaceSearch, withLabFlag, withParam } from '#lab/flags';
import { refuseSavesFromLinks, registerUrlCommand } from './url-commands';
import { registerLabCommands } from '#lab/lab-commands';
import { registerSettingsCommands } from './settings-commands';
import { CoordsLine } from './coords-line';
import { atParam, registerCoordsCommands, type Viewpoint } from './sim/coords';
import { BridgeIndex } from '#world/bridges';
import { Decks } from '#world/decks';
import { ChurchScaffold } from '#world/church-scaffold';
import { DivingTower } from '#world/diving-tower';
import { BUILDING_CELL_M, BuildingIndex, type StandingSolid } from '#world/buildings';
import { type RoofEdge, Roofs } from '#world/roofs';
import { inRoom, openRoom, type Room, roomAt, roomFloorAt } from '#world/rooms';
import { SALON_DOOR, SALON_DOOR_LEAF, salonRoom, salonSolids, withSalonSign } from '#world/salon';
import { PIZZERIA_DOOR, PIZZERIA_DOOR_LEAF, pizzeriaFrontBase, pizzeriaRoom, pizzeriaSolids } from '#world/pizzeria';
import { raceTrackMesh } from '#world/mesh/race-track-mesh';
import { groundStripMesh } from '#world/mesh/tallasen-ground';
import { A_PLAN } from '#world/tallasen';
import { TALLASEN_GROUND, TALLASEN_MARKINGS } from '#world/tallasen-markings';
import { RaceTrackIndex, startSpot } from '#world/race-track';
import { RoadClass, ROAD_WIDTH_M as ROAD_W, type WorldBounds, type WorldData } from '#world/data';
import { applyBuildingEdits, BUILDING_EDITS, type BuildingEdit, withBuildingEdits } from '#world/edits';
import { registerBuilderCommands } from './builder';
import { BuildMode } from './build-mode';
import { Heightfield } from '#world/heightfield';
import { clamp, wrap } from '#world/math';
import { col } from '#world/three-legacy';
import { makeRnd } from '#world/random';
import { nodeKey, RoadNetwork } from '#world/roads';
import { wallsBeside } from '#world/walls';
import { Surroundings } from '#world/surroundings';
import { parseCloudConfig } from '#world/clouds';
import { LakeWaves } from '#world/lake-waves';
import { buildStreetscape, sidewalkCentreM, StreetscapeIndex, streetsideBackM } from '#world/streetscape';
import { STREETSCAPE_OVERRIDES } from '#world/streetscape-overrides';
import { FURNITURE_OVERRIDES, type FurnitureOverride } from '#world/furniture/overrides';
import { FURNITURE } from '#world/furniture/definitions';
import { FootSolids } from '#world/furniture/foot-solids';
import { furnitureExclusions, lampEmitters, placeFurniture, previewFurniture } from '#world/furniture/placement';
import { StreetFurniture } from '#world/mesh/street-furniture';
import { detailLevelNamed, trunkAt, trunkFootRadiusM } from '#world/mesh/tree-models';
import { VegetationQuality, VegetationRenderer } from '#world/mesh/vegetation-renderer';
import { crownRadiusM, placeVegetation, VegetationContext, VegetationPriority } from '#world/vegetation';
import { START_STALL } from '#world/torget-ground';
import { TreeTrunks } from '#world/tree-trunks';
import { POLICE_SNAP_MAX_R_M, snapTreesAhead } from './sim/tree-snapping';
import { drawnTreeFall, TreeFalls } from './render/tree-falls';
import { IMPACT } from './sim/sounds/impacts';
import { VEGETATION_PALETTE } from '#world/vegetation-palette';
import { type GardenLayout, GardensSetting, placeGardens } from '#world/gardens';
import { GardenMeshes } from '#world/mesh/garden-meshes';
import { classifyStreetscape, sideSpecOf } from '#world/streetscape-rules';
import { houseFronts } from '#world/furniture/houses';
import { BUSSTATION_STOP_OSM, busBay } from '#world/furniture/bus-stops';
import { DrivewaySource, drivewayCrossesRoad, layoutPlots, propertyLineM } from '#world/plots';
import { buildingFamilies } from '#world/building-families';
import { houseStyles } from '#world/house-styles';
import { outbuildingDoors } from '#world/outbuilding-doors';
import { PlotOutlines } from '#world/mesh/plot-outlines';
import { PlotBoundaries, WALL_NEAR_COARSE_M, WALL_NEAR_M } from '#world/mesh/plot-boundaries';
import { BoundaryIndex, BoundaryKind, type BoundaryRun, drivewaySurface, industrialFences, layoutBoundaries } from '#world/plot-boundaries';
import { fieldBoundaries } from '#world/field-boundaries';
import { DrivewaySurfaces } from '#world/mesh/driveways';
import { deckMeshes, SLATTSJON_JETTIES } from '#world/mesh/deck-mesh';
import { churchScaffoldMesh } from '#world/mesh/church-scaffold-mesh';
import { divingTowerMesh } from '#world/mesh/diving-tower-mesh';
import { treeSpots } from '#world/trees';
import { layoutShore } from '#world/shore';
import { BATHING_JETTY, BEACH_LABEL, BEACH_SPOT, DIVING_JETTY, FENCE_RUNS, keptClear, PLANTED, rockTopAt, shallows, withSlattsjon } from '#world/slattsjon';
import { Water } from '#world/water';
import { WaterBodies } from '#world/water-shapes';
import { type Car, CarMode, DOOR_STAND_M, DRIVING, Fleet, newCar, ON_ROAD_M, registerFlatTyreCommand, TURBO_AT, WET_SINK_M } from './cars';
import { type LampState, LightsMode, lampState, lampsOff, lightLevel, lightsModeOf } from './car-lamps';
import { CarBeams } from './render/car-beams';
import { CarGlow } from './render/car-glow';
import { CarNeon } from './render/car-neon';
import { CarHeadlight } from './render/car-headlight';
import { StreetLights } from './render/street-lights';
import { StreetLamps } from './street-lamps';
import { lightAt } from './light-at';
import { CAT_R_M, CAT_TREAT, CatColony, registerDogFriendsCommand, treatsOf } from './cats';
import { Hud } from './hud';
import { Input } from './input';
import { MapOverlay } from './map-overlay';
import { EAT_KEY, INVENTORY_KEY, InventoryScreen } from './inventory-screen.svelte';
import { ModeSetupScreen } from './mode-setup-screen.svelte';
import { NoteScreen } from './note-screen.svelte';
import { HandsPlate } from './hands-plate';
import { RouteGuide } from './route-guide';
import { registerWaypointCommand, Waypoint } from './waypoint';
import { Actions, WANTED_LINES } from './actions';
import { Crowd, NPC_MAX, type Npc, PEDESTRIAN_WALL_R_M, VISIT_STAND_M } from './pedestrians';
import { SpeakerKind, Speech } from './sim/speech';
import { SpeechBubbles } from './speech-bubbles';
import { BASS_BOX_KEYS, CLOAK_KEY, CROUCH_KEY, NEON_KEY } from './car-keys';
import { ActionPrompt, SECOND_KEY } from './prompt';
import { CHARACTERS, NamedCharacter, wikiHref } from './characters';
import { Crashes } from './crashes';
import { Onlookers } from './onlookers';
import { GameLoop } from './loop';
import { installCaptureHook } from './capture-hook';
import { installTestHook } from './test-hook';
import { esc, MenuPlate, menuOwnsKey, menuSharesKey } from './menu';
import { MenuKey } from './menu-key';
import { PASTORN_BODY_R_M, Pastorn } from './pastorn';
import { Fact, type TalkStep } from './dialogue/conversation';
import { TalkMemories } from './dialogue/memories';
import { TALK_MENU_KIND, TalkCommand, type Talker, Talks } from './dialogue/talks';
import { PanelId, PanelKind, Panels } from './panels.svelte';
import { PauseMenu, pauseWhenHidden } from './pause-menu';
import { isMenuTab, LAB_TAB_TITLE, MenuTab } from './menu-tab';
import PlayIcon from '@lucide/svelte/icons/play';
import SettingsIcon from '@lucide/svelte/icons/settings';
import CircleQuestionMark from '@lucide/svelte/icons/circle-question-mark';
import Info from '@lucide/svelte/icons/info';
import FlaskConical from '@lucide/svelte/icons/flask-conical';
import Users from '@lucide/svelte/icons/users';
import { minimapSetting, SETTING_GROUPS, Settings, SETTINGS, shownSettings } from './settings.svelte';
import { layersShown, MinimapLayer } from './minimap-layers';
import { MINIMAP_ZOOM_KEYS } from './minimap-zoom';
import { Mixer } from './audio/mixer.svelte';
import { DoorSound } from './audio/door-sound';
import { EngineSound } from './audio/engine-sound';
import { AmbienceSound } from './audio/ambience-sound';
import { SirenSound } from './audio/siren-sound';
import { StepSound } from './audio/step-sound';
import { ImpactSound } from './audio/impact-sound';
import { PlaceSetting } from './audio/place';
import { SoundPlayer } from './audio/player';
import { MusicPlayer } from './audio/music';
import { registerMusicCommands } from './audio/music-commands';
import { PlacedMusic } from './audio/placed-music';
import { BassBoxes } from './bass-boxes';
import { BassBoxBeat } from './render/bass-box-beat';
import { TyreSound } from './audio/tyre-sound';
import { OtherCarsSound } from './audio/other-cars';
import { WheelSound } from './audio/wheel-sound';
import { SPACE_RANGE_M, SpaceSetting } from './audio/space';
import { registerSoundCommands } from './audio/sound-commands';
import { SoundBank } from './sim/sounds/bank';
import { DiveKind, type DiveResult } from './sim/dive';
import { GAME_INPUT } from './sim/sounds/kinds';
import { SOUND, SOUNDS, type SoundId } from './sim/sounds/library';
import { registerEngineTunables } from './sim/sounds/revs';
import { VOICE_BUDGET } from './sim/sounds/voices';
import { MUSIC_VOICES } from './sim/sounds/instruments';
import { EPA_DUNK_VOICE, PIECE, PIECES, RANGE_HURRY_BPM } from './sim/sounds/music';
import InventoryButton from './ui/InventoryButton.svelte';
import { FocusTo, LAYERS_KEY, MinimapLayersMenu } from './ui/minimap-layers.svelte';
import MinimapLayersButton from './ui/MinimapLayersButton.svelte';
import MinimapZoomButtons from './ui/MinimapZoomButtons.svelte';
import { MinimapZoom } from './ui/minimap-zoom.svelte';
import InventoryScreenView from './ui/InventoryScreen.svelte';
import ModeSetupScreenView from './ui/ModeSetupScreen.svelte';
import NoteScreenView from './ui/NoteScreen.svelte';
import SlotMachineView from './ui/SlotMachineScreen.svelte';
import { SlotMachine } from './ui/slot-machine.svelte';
import { SLOT_GAMES } from './ui/slot-games';
import AltimeterView from './ui/Altimeter.svelte';
import ToyGaugesView from './ui/ToyGauges.svelte';
import { ToyGauges } from './ui/toy-gauges.svelte';
import SettingsPanel from './ui/SettingsPanel.svelte';
import LabPanel from './ui/LabPanel.svelte';
import TunePanel from './ui/TunePanel.svelte';
import AboutPanel from './ui/AboutPanel.svelte';
import PlayPanel from './ui/PlayPanel.svelte';
import type { Friends } from './net/friends.svelte';
import type { RemoteToys } from './net/remote-toys';
import type { ToyRoom } from './net/session';
import { Connector, JOIN_NOTICE_ID, joinLine, NetParam } from './net/connector-names';
import { relayNotice } from './net/relay-transport';
import { ModeNow, PlayCounts } from './menu-tabs.svelte';
import { Gateways } from './gateways';
import { ARENA_GATEWAYS, arenaSite, trainingSite, donutSite, GATEWAY_PARAM, GatewayId, type GatewaySite, WITNESS_YARD, witnessSite, GILLET_TREE, gilletNoticeSite, NOTE_BOARD_Y_M, hagabananSite, bossmakarnSite, paddockSite, JETSKI_MOORING, JETSKI_SHORE_M, prickskyttSite, RC_STAND_SPOT, rcStandSite, skjutbananSite, tallasenSite, vattenskoterSite, closetSite } from './sim/gateways';
import { placeGatewayHosts } from './render/gateway-hosts';
import { GILLET_DOORWAY, GILLET_HOST_R_M, GilletHost } from './gillet-host';
import { GunnarMeshes } from './render/gunnar';
import { PastornMeshes } from './render/pastorn';
import { placeNoteBoards } from './render/notes';
import { MarkMeshes } from './render/mark-meshes';
import { KioskCatMenus } from './kiosk-cat-menus';
import { KioskVisits } from './kiosk-visits';
import { Pets } from './pets';
import { Commands, refuse } from './commands';
import { CashRain } from './cash-rain';
import { Confetti } from './confetti';
import { consoleOwnsKey, DevConsole } from './devconsole';
import { newWallet, registerWalletCommands, TRISS_KR } from './economy';
import { SkrotenGate } from './skroten-gate';
import { ClosingTime } from './closing-time';
import { GILLET_HOURS, isOpenAt, PIZZERIA_HOURS, SALON_HOURS, SKROTEN_HOURS, type Weekday, weekdayOf } from './opening-hours';
import { CAN_SPOTS, canDayOf, CanPickup, cansLying, keepDay, pickUpCan, registerCanCommands, rollCans, TOMBURK } from './sim/cans';
import { PANT_LINES, PANT_MACHINE_AT, PANT_STAND_AT, Pantmaskin } from './pant';
import { isFeeding, owedKr, PANT_SEED } from './sim/pant';
import { CanProps, PantFace, placePantMachine } from './render/can-meshes';
import { carsForSale, paintsByName, Skroten } from './skroten';
import { Garage } from './garage';
import { RecentColours } from './recent-colours';
import { garageScreen } from './garage-hud';
import { BuilderTab, LookBuilder } from './look-builder';
import { LookBuilderHud } from './look-builder-hud';
import type { StandIn } from './render/stand-in';
import { CHARACTER_PARAM, parsePlayable, Playable, PLAYABLES } from './sim/playable';
import { AppearanceStore } from './appearance-store';
import { ARENA_RACK, Arena, ROOM_RACK, registerArenaTunables } from './arena';
import { DiveRun } from './dive-run';
import { trainingFloorAt } from './sim/arena-stages';
import { RecordsStore } from './records-store';
import { GALLERY_SPOT, offRange } from './sim/shooting-gallery';
import { ShootingGallery } from './shooting-gallery';
import { SHOWROOM_DARK, Showroom } from './render/showroom';
import { inYard, nearYard, SKROT_HALL, yardFloorAt, yardLayout } from './skroten-yard';
import { DOG_R_M, YardDog } from './yard-dog';
import { YardDogMesh } from './render/yard-dog-mesh';
import { OWNER_R_M, OwnerMode, YardOwner } from './yard-owner';
import { MOOSE_HIT_KEEP, MooseHerd } from './moose';
import { MooseMesh } from './render/moose-mesh';
import { SkrotenMeshes } from './render/skroten';
import { SalonMeshes } from './render/salon';
import { PizzeriaMeshes } from './render/pizzeria';
import { Salon, salonGoTarget } from './salon';
import { JanneVegas } from './janne-vegas';
import { BANDIT_SEED_SALT } from './sim/bandit';
import { PizzeriaSpot, pizzeriaGoTarget } from './pizzeria';
import { salonDoorstep, ShopDoor } from './shop-door';
import { PriceTags } from './render/price-tags';
import { GO_REFUSAL, KIOSK, KIOSK_MARK, kioskBaseY, kioskPoint, onMaps, type Place, Places, SAFEHOUSES } from './places';
import { flipLimiter, flipNeon, topSpeedOf } from './sim/upgrades';
import { BassBoxMode, flipBassBox, turnBassBox } from './sim/parts/bass-box';
import { MoveMeter } from './move-meter';
import { newStamina, registerStaminaCommands, SPENT_SHARE, staminaShare } from './stamina';
import { CAT_SCRATCH_HP, canHurt, CRASH_MIN_MS, crackLevel, damageCar, LOW_HP, hurt, newHealth, registerCarDamageCommand, registerHealthCommands, wrecked } from './health';
import { type FootMoves, HOME, HOP, seenLiftM, standAt, swimmingNow } from './player';
import { type BodyKick, newRock, rockBody } from './sim/body-recoil';
import { isDown, knockDown, newKnockdown, standUp } from './sim/knockdown';
import { STEP_S } from './sim/fixed-step';
import { EMOTE_REFUSAL, EmoteId, type EmoteRefusal, type Emoting, registerEmoteCommand, startEmote } from './emotes';
import { PlayerPose } from './render/player-pose';
import { BikeRider } from './render/bike-rider';
import { CarEntry } from './render/car-entry';
import type { Pose } from './render/smoothing';
import { Wanted } from './police';
import { PoliceRadio, RadioEvent } from './sim/police-radio';
import { physicsClearLine } from './sim/police-sight';
import { raiseYourNoises, type YouHeard } from './sim/player-noises';
import { type ClearLine, NOISE_RADIUS_M, NoiseKind, NoiseSource, Noises, SightPose, type SightTarget } from './sim/senses';
import { DeedKind, NOBODY_NOTICED } from './sim/witness-modes';
import { WitnessHud } from './witness-hud';
import { WitnessLab } from './witness-lab';
import { registerSenseCommands, SenseDebug } from './sense-debug';
import { SenseDebugView } from './render/sense-debug-view';
import { raggarOf } from './sim/raggar';
import type { DonutLab } from './donut-lab';
import { DONUT_LOT_ID, DONUT_START, loanOver } from './sim/donuts';
import { quoted } from './dialogue/lines';
import { Ragdolls } from './ragdolls';
import { Melee } from './melee';
import { GlassShards } from './render/glass-shards';
import { Breakables } from './sim/breakables';
import { Glass, panesOf } from './sim/glass-panes';
import { throwDriver } from './thrown-driver';
import { ThrownRider, throwsRider } from './thrown-rider';
import { Pickadoll } from './pickadoll';
import { GunHold, ShotFx } from './render/shot-fx';
import { WeaponSound } from './audio/weapon-sound';
import type { CrewsLab } from './crews-lab';
import type { CrewMembers } from './render/crew-members';
import type { BassWaves } from './render/bass-waves';
import type { HeistLab, HeistMarker } from './heist-lab';
import type { ToySound } from './audio/toy-sound';
import type { RcLab } from './rc-lab';
import type { RcHeliMesh } from './render/rc-heli-mesh';
import type { RcAimCross, RcAimTarget, RcPlaneMesh } from './render/rc-plane-mesh';
import type { ToyParts } from './render/toy-parts-mesh';
import type { ToyBuild } from './sim/toy-parts';
import type { RingCourseHud } from './ring-course-hud';
import type { RingRun } from './ring-run';
import type { DeliveryRun } from './delivery-run';
import type { DeliveryMeshes } from './render/delivery-meshes';
import type { RcPlay } from './rc-play';
import type { ToyBuildsStore } from './toy-builds-store';
import type { RingMeshes } from './render/ring-meshes';
import type { KnallenLab } from './knallen-lab';
import type { HorsesLab } from './horses-lab';
import type { HeistHud } from './heist-hud';
import type { HeistProps } from './render/heist-props';
import { BANK_HEIST, START_HEADING } from './sim/bank-heist';
import { KioskKeeperMeshes } from './render/kiosk-keeper';
import { ShutterSound } from './audio/shutter-sound';
import { BackHatchSound } from './audio/back-hatch-sound';
import { HornSound } from './audio/horn-sound';
import { PART_SLOTS } from './sim/car-part-types';
import { LAB_KEYS } from './weapon-keys';
import { KioskKeeperId, KioskSide, kioskSideAt } from './cast/kiosk-keeper';
import { KioskBackHatch } from './kiosk-back-hatch';
import { KioskShutter } from './kiosk-shutter';
import { RagdollMeshes } from './render/ragdoll-meshes';
import { placeBuildings } from './render/places';
import { GroundTexture } from './render/ground-texture';
import { FlakeWarmer } from './render/paint-flakes';
import { BAR_BLUE, BAR_RED, barGeo, barMat, blob, blobParts, blobTex, boxGeo, mergeGeo, carGeo, carMatFor, sharesCarGeo, dressPerson, geoCache, playerPerson, PROFILES, paintMat, personParts, swimmerParts, lampGeo, TRACTOR_CAB } from './render/models';
import { AdaptivePixelRatio } from './sim/pixel-ratio';
import { buildStage, pixelRatio, pixelRatioParam, SUN_DIR, setUpRenderer, wantsMsaa } from './render/stage';
import { type MakeScreenInk, ToonStyle } from './render/toon-style';
import { LitWindows } from './render/lit-windows';
import { lightPast, WindowSpill } from './render/window-spill';
import { addShopfronts, lightShopfronts } from './render/shopfronts';
import { addSigns } from './render/signs';
import { churchyardSolids, layoutGraves } from '#world/churchyard';
import { type FreeChurchModels, loadFreeChurches } from './render/landmark-glb';
import { addLandmarks } from './render/landmarks';
import { withLandmarkSigns } from '#world/landmark-signs';
import { landmarkRoofAt, landmarksByBuilding, LANDMARKS, landmarkSolids, landmarkWaysIn, landmarkSteps, landmarkLamps, withLandmarks, withoutBareLandmarks } from '#world/landmarks';
import { addPetrolStations } from './render/petrol-stations';
import { pumpSpot, stationLamp, stationSpot, wayIn, withForecourts, withShopsCut } from '#world/petrol-stations';
import { planShopfronts, planSigns, type Shopfront } from '#world/signage';
import { addBridges, addBuildings, addRoadRibbons, addStreetscapeMeshes, addTerrain, addTrees, addWater } from './render/world-meshes';
import { WINDOW_FRAMES_COARSE_M, WINDOW_FRAMES_M } from './render/window-frames';
import { canBeDriven, type CarType, isRidden, Locomotion, newCarPaints, specFor } from './sim/vehicle-spec';
import { hullShoreDistance } from './sim/water-drive';
import { Tunables } from './sim/tunables';
import { registerCarTunables } from './sim/car-tunables';
import { registerPhysicsTunables } from './sim/physics-tunables';
import { registerCharacterTunables } from './sim/character-tunables';
import { canUse, combineMoves, hasMove, Item, MAX_TIER, Move, nothingWorn, parseWear, DEFAULT_WEAR, WEAR_PARAM } from './sim/items';
import type { ConnyLab } from './conny-lab';
import type { LillebrorLab } from './lillebror-lab';
import type { CloakLab } from './cloak-lab';
import { WornItems } from './render/worn-items';
import { registerRapierDriveTunables } from './sim/rapier-drive-tunables';
import { registerGunFeelTunables } from './sim/gun-feel';
import { registerMinigunTunables } from './sim/gun-heat';
import { registerTunableCommands } from './sim/tunable-commands';
import { Perf, PerfSection } from './sim/perf';
import { registerPerfCommands } from './sim/perf-commands';
import { countOf, give, handsLine, hold, Items, registerInventoryCommands, roomFor, stow, stowForCar, take } from './sim/inventory';
import { stowUnlessWeapon } from './sim/loadout';
import { inFrontOf, type Pickup, pickupInReach } from './sim/pickups';
import { gunKeyOf, OSTKAKA, PASTORNS_BIBEL } from './sim/drops';
import { Drops, EAT_COMMAND } from './drops';
import { DropProps } from './render/drop-props';
import { withRangeHills } from './sim/range-hills';
import { Keeper } from './sim/riding';
import { clearOfRange, cottageSillAt, cottageStepAt, GUN_BENCH, PAVILION, pavilionFloorAt, RANGE_HEADING, RANGE_YAW, rangeAt, rangeDriveways, rangeSolids, withPathRoundRange } from './sim/shooting-range';
import { WEAPON_TABLE } from './sim/weapon-table';
import { SHOVEL, SHOVEL_PICKUP } from './sim/shovel';
import { heldModel, PickupProps } from './render/pickup-props';
import { newGameState, newViewState, TITLE_CARD_S } from './state';
import { Loader } from './sim/loader';
import { ToyKind } from './sim/toy-kinds';
import { BUILDING_MODELS_FAILED, BUILDING_MODELS_PART, CAR_MODELS_FAILED, CAR_MODELS_PART, COLLISION_FAILED, COLLISION_PART, LAB_FAILED, LAB_PART, LoadPartId, SETUP_STEPS, TOYS_FAILED, TOYS_PART } from './sim/loading-lines';
import { LOADING_PARAM, parseLoadingScenarios } from './sim/loading-scenarios';
import { STALE_DEPLOY_EVENT } from './stale-deploy';
import { LoadingView, simulated, untilPainted } from './ui/loading.svelte';
import { showSetupFailure } from './ui/setup-failure';
import { Trisslott, trisslottSeed } from './trisslott';
import { HotPotato, POTATO_NAMES, registerPotatoTunables } from './hot-potato';
import { PotatoPlayers } from './render/potato-players';
import { CycleSetting, SunraysSetting, gameMomentOf, hourOf, makePace, makeRealClock, makeSky, pausedSkyMs, registerDayCommands, setHour, setToUtc, skyAt, stepClock } from './day-cycle';
import { DebugView, showsDebugView } from './debug-view';
import { linesNeedToys, MODES } from './built-in-macros';
import { Macros } from './macros';
import { Daylight, type DaylightTargets } from './render/daylight';
import { SunStreaks } from './render/sun-streaks';
import { towerFade } from './render/tower-fade';
import { Sniper } from './sniper';

// A setup that throws, anywhere below and in any step, rejects this function: the fail message then says what broke, in place
// of a Start that says Loading… for good, and the jokes stop (#2196); once Start is ready it covers nothing. The error
// goes on to the console as before. The parts allowed to fail catch their own errors, so they never get here
let stopJokes = () => {};
(async function () {
'use strict';
// the optional fields are absent from the JSON's inferred type when the snapshot has none, so read it as WorldData
const mapped = data as unknown as WorldData, unedited = withLandmarks(withShopsCut(withSlattsjon(mapped)));   // the builder's keys and previews start from it (#779)
const { data: editedWorld, unmatched: unmatchedEdits, addedKeys } = withBuildingEdits(unedited);
const { data: D, stations: petrolStations } = withForecourts(withPathRoundRange(editedWorld));   // the petrol stations (#798, src/world/petrol-stations.ts), their forecourts among the car parks; the footpath across the shooting range led round it (src/game/sim/shooting-range.ts)
if (unmatchedEdits.length) console.warn(`Builder: ${unmatchedEdits.length} building edit(s) match no building`, unmatchedEdits);
// every id asked for is in the game's page
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const BOUNDS = D.bounds;
// seeded streams: rnd() drives the world and gameplay; side systems get their own stream so they don't shift its rolls
const rnd = makeRnd(57355);
const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
// the shared state that the sections below and the modules read and write (src/game/state.ts)
const game = newGameState();
// every item there is (src/game/sim/inventory.ts, #713): each module's items are registered here; what you own is game.inventory
const items = new Items();
items.register(CAT_TREAT);
items.register(SHOVEL);
items.register(TOMBURK);   // the empty cans you pant at Hemköp (src/game/sim/cans.ts)
items.register(OSTKAKA);   // Vrigstads ostkaka, set out in the village (src/game/drops.ts): into the bag, eaten from it (eat-ostkaka)
items.register(PASTORNS_BIBEL);   // Pastorn's Bible, lost in the village (#4): into the bag, to give back
const START_CAM: [yaw: number, pitch: number] = [0.6, 0.34];   // camera yaw and pitch at Start
const view = newViewState(START_CAM[0], START_CAM[1]);

// ---------- loading: what the game is loading, on the start screen and the HUD (#542: src/game/sim/loader.ts, src/game/ui/loading.svelte.ts) ----------
// each step of the setup below begins with `await step(…)`, which shows its line and lets the page paint before it runs;
// the first runs without a paint, so Start listens for a tap, and the relay's notice is above it, before the page shows;
// Start says Loading… until the last step is done. Optional parts (Rapier, the car models) register further down
const loader = new Loader(() => performance.now());
const setup = loader.steps(SETUP_STEPS);
const loadingView = new LoadingView(loader, { go: $('go') as HTMLButtonElement, plates: $('tr'), isStarted: () => game.started, rnd: makeRnd(Date.now() % 1e9) });   // the jokes' own stream, different on each visit
stopJokes = () => loadingView.stopJokes();
// ?dev&loading=slow,no-physics plays the load as on a slow connection or a weak device (src/game/sim/loading-scenarios.ts)
// dev mode (#218): on with pnpm run dev, or with ?dev on any build (preview links too). § or ` then opens the dev console.
// Read before the setup starts, for ?loading=, and before the renderer is made, for ?dpr=
const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');
const loadingQs = new URLSearchParams(location.search);
const { simulation: loadingSimulation, unknown: unknownLoading } = parseLoadingScenarios(DEV ? loadingQs.get(LOADING_PARAM) : null);
if (loadingQs.has(LOADING_PARAM) && !DEV) console.warn('?loading= works in dev mode only: add ?dev');
if (unknownLoading.length) console.warn(`?loading= doesn't know ${unknownLoading.join(', ')}`);
if (loadingSimulation.scenarios.length) console.warn(`Loading: simulating ${loadingSimulation.scenarios.join(', ')}`);
const step = async (id: LoadPartId) => { setup.begin(id); await untilPainted(); await simulated({ delayMs: loadingSimulation.stepDelayMs(id), fails: loadingSimulation.stepFails(id) }); };
// A lab experiment's code is a file of its own (#1267), fetched once its flag is on: counted while it downloads, as the car models are
const labDownloads = loader.counter(LoadPartId.LAB, LAB_PART, LAB_FAILED);
const labWork: Promise<unknown>[] = [];   // every lab download asked for, so a link's lines can wait for them (runLinkLines)
const labLoad = <T>(work: Promise<T>): Promise<T> => { labDownloads.ask(); labWork.push(work); work.then(() => labDownloads.settle(), () => labDownloads.settle(true)); return work; };
const toysDownloads = loader.counter(LoadPartId.TOYS, TOYS_PART, TOYS_FAILED);
const toysWork: Promise<unknown>[] = [];   // the RC toys' downloads, waited for only by a link's lines that need the toys (linesNeedToys), so every other ?mode= and ?cmd= runs at once
let toysFailed = false;   // a toys' download or its setup failed: E at Lillebror says so, as they don't load before a reload
const toysLoad = <T>(work: Promise<T>): Promise<T> => { toysDownloads.ask(); toysWork.push(work); work.then(() => toysDownloads.settle(), () => toysDownloads.settle(true)); return work; };   // the RC toys' files, counted on a line of their own
let freeChurchModels: Promise<FreeChurchModels> | null = loadFreeChurches(loader.counter(LoadPartId.BUILDING_MODELS, BUILDING_MODELS_PART, BUILDING_MODELS_FAILED), loadingSimulation.models.fails ? () => simulated(loadingSimulation.models) : undefined);   // fetched while the ground is set up, waited for at the landmarks, and let go once drawn
setup.begin(LoadPartId.HEIGHTS);

// ---------- terrain height (matches the mesh triangles exactly), with the rivers' channels and the lakes' shores cut in ----------
// the water bodies read the uncut ground for their levels; everything else stands on the cut one (src/world/water-shapes.ts)
// the world's queries are bound once, so the code below calls them as plain functions
const waterT0 = performance.now(), baseGround = new Heightfield(D), waterBodies = new WaterBodies(D, baseGround, { levelsFrom: mapped, shallows });
const heightfield = new Heightfield(D, { cut: withRangeHills(waterBodies) }), hAt = heightfield.heightAt.bind(heightfield);   // the water carved in, the shooting range's banks heaped up (src/game/sim/range-hills.ts)
// the mapped bridges (#238): their decks follow the ground before the channels are cut, so they span them at the
// approaches' height; they are the ground within their footprints, carry the road ribbons, and keep reeds out from under them
const bridges = new BridgeIndex(D, baseGround, heightfield);
// Slättsjön's jetties (#2602): decks over the lake that are no bridge, dry and the ground within their planks
const jetties = new Decks([BATHING_JETTY, DIVING_JETTY], (x, z) => waterBodies.levelAt(x, z)), onDecks = (x: number, z: number) => bridges.onDeck(x, z) || jetties.onDeck(x, z);
const shore = layoutShore(waterBodies, baseGround, (x, z) => onDecks(x, z) || keptClear(x, z)), waterCutMs = performance.now() - waterT0;
const _n = new THREE.Vector3();
// what a car tilts with: on a bridge deck the uncut ground the deck follows, not the channel bank cut under it; a jetty is level
const normalAt = (x: number, z: number) => (jetties.onDeck(x, z) ? _n.set(0, 1, 0) : (bridges.onDeck(x, z) ? baseGround : heightfield).normalAt(x, z, _n));

// ---------- lab: opt-in experiments, switched on with ?lab=<id>,<id> (src/lab/flags.ts) ----------
// an experiment's code lives where it belongs, and lab.on('<id>') gates it where it's wired in below (#323);
// code behind a gate is loaded with import(), so with everything off the game runs exactly as without the lab.
// Experiments start after the renderer check below, so none starts behind the fail screen. One that fails to load or
// start should only warn.
// The older ?lab=conny, ?lab=lillebror and ?lab=kaparen as ?lab=characters&character=<id> (characterLabsAsPicker, #1872),
// and ?lab=powers as ?lab=characters&wear=<its items> (powersLabAsWear)
{ const search = powersLabAsWear(characterLabsAsPicker(location.search)); if (search !== location.search) replaceSearch(search); }
const lab = LabFlags.fromSearch(location.search);
// who you play as (#1872): with ?lab=characters, ?character=conny, lillebror or kaparen, picked in the character builder;
// null without the lab, when you play yourself and the builder has no Characters tab (src/game/sim/playable.ts)
const character = lab.on('characters') ? parsePlayable(new URLSearchParams(location.search).get(CHARACTER_PARAM)) : null;
const playingAs = character ?? Playable.YOU;
// what you wear decides how you move (docs/plans/powers.md): a character starts in their kit at the top tier, Conny the
// rocket and lillebror the sneakers, and with ?lab=characters ?wear=raketen:3,dojorna:1 puts any items on the box person
// instead (that build for an empty one). Their labs load by what's worn
const worn = nothingWorn();
const hasWearParam = lab.on('characters') && new URLSearchParams(location.search).has(WEAR_PARAM);
if (hasWearParam) { const parsed = parseWear(new URLSearchParams(location.search).get(WEAR_PARAM) || DEFAULT_WEAR); Object.assign(worn, parsed.worn); for (const problem of parsed.problems) console.warn(`wear: ${problem}`); }
else { const kit = PLAYABLES[playingAs].kit; if (kit) worn[kit] = MAX_TIER; }
const hasPower = (move: Move) => hasMove(worn, move);
// each worn item's foot moves once its code has loaded, and all of them as one, in their slots' order (sim/items.ts)
const wornMoves: Partial<Record<Item, FootMoves>> = {};
let powerMoves: FootMoves | null = null;
const joinPowers = () => { powerMoves = combineMoves(wornMoves); };
// what an item's moves see: one that yields waits while another item holds the body, as the sneakers on a wall do
const canPower = (move: Move) => canUse(worn, move, !!powerMoves?.holdsBody?.());
// whose body you have: Conny's or lillebror's when you play them, the box person with ?wear=, whatever is worn
const connyBody = playingAs === Playable.CONNY && !hasWearParam, lillebrorBody = playingAs === Playable.LILLEBROR && !hasWearParam;

// ---------- renderer and stage: fog, lights, sky and camera (src/game/render/stage.ts) ----------
let canvas = $('gl') as HTMLCanvasElement;
const coarse = matchMedia('(pointer: coarse)').matches;
// ?dev&dpr=2 forces the pixel ratio, past the limit that keeps a phone's frame cheap: a frame that fits the screen's
// rate reads the same on every renderer, so a measurement has to raise the load (#57)
const dprParam = new URLSearchParams(location.search).get('dpr');
const forcedPixelRatio = dprParam !== null && DEV ? pixelRatioParam(dprParam) : null;
if (dprParam !== null && !DEV) console.warn('?dpr= works in dev mode only: add ?dev');
else if (dprParam !== null && forcedPixelRatio === null) console.warn(`?dpr= needs a number from 0.5 to 4, not "${dprParam}"`);
// the ratio both renderers draw at; antialias is fixed when a renderer is made, so either decides it from this too,
// a forced one included, so a measurement at ?dpr=2 costs what a player's 2× screen does
const drawPixelRatio = forcedPixelRatio ?? pixelRatio(coarse, devicePixelRatio);
// drops when the GPU can't keep up, and comes back (#2637). A forced ratio stays, and so does the capture rig's (tools/trailer), whose frames are slow on purpose
const adaptiveRatio = forcedPixelRatio === null && !new URLSearchParams(location.search).has('capture') ? new AdaptivePixelRatio(drawPixelRatio) : null;
// Start isn't wired until the end of this setup. A tap on Start while the game was loading is kept, and starts the
// game once it can (#870)
let startTap: MouseEvent | null = null;
const keepStartTap = (e: MouseEvent) => { startTap = e; loadingView.keepStart(); };
$('go').addEventListener('click', keepStartTap);
// ?lab=multiplayer&net=relay: what joining tells the relay shows above Start before this code keeps any tap, so a tap kept from here on was made with it in view (net/start.ts takes the line over, and joins only after Start)
const relayJoin = lab.on('multiplayer') && new URLSearchParams(location.search).get(NetParam.NET) === Connector.RELAY;
if (relayJoin) { const line = document.createElement('p'); line.id = JOIN_NOTICE_ID; line.className = 'fine'; line.textContent = joinLine(relayNotice()); $('go-box').before(line); }
// a tap before this code had arrived: the page marked Start with how it was pressed (its markEarlyTap). Not with the relay's notice, which wasn't on the page yet: the player taps again with it in view
const earlyTap = ($('go') as HTMLButtonElement).dataset.tapped; if (earlyTap !== undefined && !relayJoin) keepStartTap(new PointerEvent('click', { pointerType: earlyTap }));
// ---------- settings: the player's, saved in the browser (src/game/settings.svelte.ts, #78) ----------
// made before the renderer starts: Force WebGL 2 decides which backend it draws on
// localStorage itself throws where site data is blocked; the settings then keep their defaults and aren't saved
// a setting the address gives (?outlines=off) holds for this visit, unsaved; a change to it is written back there, so a reload keeps it
const settings = new Settings((() => { try { return localStorage; } catch { return null; } })(), { search: () => location.search, replace: replaceSearch }, { highContrast: matchMedia(HIGH_CONTRAST_QUERY).matches });
const celShaded = settings.get(SETTINGS.CEL_SHADED);   // read once: the houses are built for one look or the other

// the tab's own storage remembers a lost WebGPU device (below); it throws where site data is blocked
const tabStore = (() => { try { return sessionStorage; } catch { return null; } })();
const forcedWebGL2 = settings.get(SETTINGS.FORCE_WEBGL2);
const gpuSearch = forcedWebGL2 ? forceWebGL2(location.search) : searchAfterLoss(location.search, tabStore);
if (gpuSearch !== location.search && !forcedWebGL2) console.warn('WebGPU renderer lost its device twice: this tab draws on WebGL 2 until it is closed');
await step(LoadPartId.RENDERER);
// three's WebGPURenderer (#876), on WebGPU or its WebGL 2 fallback: a start that hangs is tried again on WebGL 2, on a
// fresh canvas (startOnCanvas says why), and where that fails too the page can't draw
let started = await startOnCanvas(canvas, gpuSearch, wantsMsaa(drawPixelRatio));
// the saved Force WebGL 2 setting can't be turned off from the fail screen, which covers the menu: where WebGL 2 fails with it on, WebGPU gets its try,
// unless this tab already lost two WebGPU devices, which would only reload the page again and again, or the address itself asks for WebGL 2 (?gpu=webgl2),
// which would only start it again; a rescue that hangs isn't tried on WebGL 2 a second time (#2498)
if (!started.gpu && forcedWebGL2 && searchAfterLoss(location.search, tabStore) === location.search && loadingQs.get(GPU_PARAM) !== GpuBackend.WEBGL2) started = await startOnCanvas(started.canvas, location.search, wantsMsaa(drawPixelRatio), { retryOnWebGL2: false });
canvas = started.canvas;
if (!started.gpu) { $('fail').hidden = false; $('ui').hidden = true; $('intro').hidden = true; $('intro').inert = true; return; }
const gpu: WebGPUStart = started.gpu;
// typed as a WebGLRenderer, which it stands in for: every call the game makes on one, it has too, but for the two
// capabilities read below and renderer.info, which come from gpu instead
const renderer = gpu.renderer as unknown as THREE.WebGLRenderer;
const drawnWith = gpu.backend;   // shown by the dev overlay and the pause menu's About
// a phone can drop the WebGL context when the app is in the background (#69): without this the canvas freezes black.
// preventDefault is what lets the browser restore it; the game's GPU resources are many, so a restore reloads the page.
// The 'lost' class hides all else in #stage, so a menu that opens later (Esc) can't cover the message
const showGraphicsLost = () => { $('fail').textContent = 'The graphics were interrupted. Waiting for them to come back…'; $('fail').hidden = false; $('stage').classList.add('lost'); };
// a lost WebGPU device never comes back, so the page reloads once it's in view, and a second loss soon after keeps the tab on WebGL 2 (src/game/render/device-loss.ts)
reloadAfterLoss(canvas, gpu, showGraphicsLost, tabStore);
setUpRenderer(renderer, drawPixelRatio);
const { scene, camera, hemi, sun, skyDome } = buildStage(coarse, location.search);
const maxAnisotropy = gpu.maxAnisotropy;

// the Rapier car's drive, in the shared world, once that world has loaded
let rapierDrive: RapierDrive | null = null;
let treeTrunks: TreeTrunks | null = null;   // the trees' trunks, once made below: the Rapier car's body meets them through its drive, not collide
// the Rapier car's drive while the shared world runs: once that world has stopped after an error, the drive goes and
// the car is back on drive(), rather than reading a body that never moves again
const liveRapierDrive = () => (rapierDrive && !rapierLab?.world ? (rapierDrive = null) : rapierDrive);
// runs a Rapier call the shared world's own guard doesn't cover (runRapierWorld): an error thrown in a step update would end
// every frame, so the first one drops the drive, its body leaves the world, and the car is back on drive() and the game's
// own walls; false, for the guard's caller. The calls made every step catch inline with it rather than go through
// rapierSafely, which would make a closure each step
const dropRapierDrive = (err: unknown) => { const d = rapierDrive; rapierDrive = null; console.warn('Rapier driving failed, and has stopped', err); try { d?.drop(); } catch (e) { console.warn('Rapier driving could not take its body out', e); } };
const rapierSafely = (f: () => void) => { try { f(); return true; } catch (err) { dropRapierDrive(err); return false; } };   // a one-off call; true when it ran
const stepRapierDrive = (d: RapierDrive, c: Car, thr: number, steer: number, brake: boolean, dt: number) => { try { d.step(c, thr, steer, brake, dt); return true; } catch (err) { dropRapierDrive(err); return false; } };
const holdRapierInPlace = (d: RapierDrive, c: Car) => { try { d.holdInPlace(c); } catch (err) { dropRapierDrive(err); } };
const towPull = { ax: 0, az: 0 }; // Entrahaken's tow pulling the car you drive (m/s²; ?character=kaparen, #1494), set by the weapons, applied in each step
if (lab.on('hello')) console.info('Lab: hello is on.'); // the smallest gate, for trying the flags

// ---------- film grain: ISO 800 grain over the whole page, title screen and menus included (src/game/presentation/, #2172) ----------
// on by default and barely noticeable; made after the renderer check, so the fail screen stays clean; the Graphics settings' switch and slider change it while you play, and switched off it leaves no layer. Still until Start, as they can't be reached before it (#2174)
const grainAmount = () => (settings.get(SETTINGS.GRAIN) ? settings.get(SETTINGS.GRAIN_AMOUNT) : 0);
const filmGrain = new FilmGrain(document.body, grainAmount());
settings.watch(SETTINGS.GRAIN, () => { filmGrain.amount = grainAmount(); });
settings.watch(SETTINGS.GRAIN_AMOUNT, () => { filmGrain.amount = grainAmount(); });

// ---------- time of day: Swedish time, at the real pace and through the night, on today's date (#1677: src/game/day-cycle.ts, src/game/render/daylight.ts) ----------
// ?time=18.5 starts at that hour today and runs from there; ?cycle=off holds it there, and a link's time holds for its visit. Without one, the pause
// menu's Time settings say where the clock starts (#1871): Swedish time, or the hour the last visit left off at, running or held. The console's `time` changes them while you play (#575)
const dayQs = new URLSearchParams(location.search);
let linkTime = dayQs.has('time') || dayQs.has('cycle');   // the hour a link gives isn't saved, nor one a ?mode= or ?cmd= sets with `time` (runningLinkLines), until you change the time yourself
const swedishTime = linkTime ? !dayQs.get('time') && dayQs.get('cycle') !== CycleSetting.OFF : settings.get(SETTINGS.SWEDISH_TIME);
const startHour = linkTime ? (dayQs.get('time') ? Number(dayQs.get('time')) : undefined) : swedishTime ? undefined : settings.get(SETTINGS.HOUR);   // undefined: now
const dayClock = makeRealClock(Date.now(), startHour), dayPace = makePace(linkTime ? dayQs.get('cycle') !== CycleSetting.OFF : swedishTime || settings.get(SETTINGS.CLOCK_RUNS));
dayPace.real = swedishTime;
const daylight = new Daylight({ sun, hemi, sunDir: SUN_DIR, dome: skyDome.uniforms as DaylightTargets['dome'], fog: (scene.fog as THREE.FogExp2).color, background: scene.background as THREE.Color });
const sky = skyAt(dayClock, makeSky());
daylight.apply(sky);
// the clock moves on the game's steps, and by real time while paused (passPausedTime), not on the title screen: Start begins at the start hour.
// The light follows once a frame, when a step moved it: at 60 steps a second the sun moves 0.1° a step at `time speed 20`, too little to see step
let dayMoved = false;   // a step moved the clock since the light was last worked out
function stepDay(dt: number) { if (game.started && stepClock(dayClock, dayPace, dt)) dayMoved = true; streetLamps.step(lightLevel(dayClock, LightsMode.AUTO), game.clockS); }   // the street lamps with the clock, before anyone thinks: the rules read how lit a spot is (light-at.ts), so they strike on a step, not on a drawn frame, and on the clock's dark, never ?lights='s
const REAL_SYNC_MS = 1000;   // how often a real clock reads the computer's: the sun moves 0.004° a second
let realSyncedAt = 0;
function syncRealClock() { const now = Date.now(); if (dayPace.real && dayPace.running && now - realSyncedAt >= REAL_SYNC_MS) { realSyncedAt = now; setToUtc(dayClock, now); dayMoved = true; } }
// while paused the time of day keeps going: the clock by the frame's real time, the real one from the computer's. The menu
// draws the scene only when it changed, so the sky is drawn again every 30 s at the normal pace, sooner on a faster clock
// (pausedSkyMs, #2002); the lamps land lit or dark at once, as after a `time`, since the game's time they warm up by stands still
let skyDrawnAt = 0;   // performance.now() when a frame last drew the sky: the menu's first draw starts the wait too
function landLamps() { const d = lightLevel(dayClock, LightsMode.AUTO); streetLamps.land(d, game.clockS); streetLamps.step(d, game.clockS); }   // lit or dark at once for the clock's dark, and stepped here, as a paused game takes no steps
function passPausedTime(dt: number) { if (game.started && stepClock(dayClock, dayPace, dt)) dayMoved = true; syncRealClock(); const now = performance.now(); if (!dayMoved || now - skyDrawnAt < pausedSkyMs(dayPace)) return false; landLamps(); return true; }
function updateDaylight(dt: number) { skyDrawnAt = performance.now(); if (game.paused) keepTimeSettings(); syncRealClock(); if (dayMoved) { dayMoved = false; daylight.apply(skyAt(dayClock, sky)); } waterLook.tick(dt, daylight.sunIntensity > 0 ? (daylight.glint * sun.intensity) / daylight.sunIntensity : 0); }   // no direct sun midway through the night skip: 0, not 0/0
// the pause menu's Time settings and the clock (#1871): a change in the menu moves the clock; the clock's own moves, the hour as it runs and a console
// `time`, show in the menu as it draws and are saved, so the next visit starts where this one left off. Swedish time held by `time hold` shows as a held hour
const MINUTE_H = 1 / 60;
function keepTimeSettings(save = !linkTime) {
  const swedish = !!dayPace.real && dayPace.running;
  settings.track(SETTINGS.SWEDISH_TIME, swedish, { save });
  settings.track(SETTINGS.HOUR, Math.round(hourOf(dayClock) / MINUTE_H) * MINUTE_H, { save: save && !swedish });   // to the minute, the menu's own: saved once a minute at most, and not while Swedish time sets it
  if (!swedish) settings.track(SETTINGS.CLOCK_RUNS, dayPace.running, { save });   // Swedish time always runs: whether yours does is kept for when it's off
}
keepTimeSettings();
document.addEventListener('visibilitychange', () => { if (document.hidden) keepTimeSettings(); });   // closed or put away while playing: the hour it left off at, which a phone may not say on pagehide
function timeChanged() { linkTime = false; daylight.apply(skyAt(dayClock, sky)); landLamps(); keepTimeSettings(); loop.redraw(); }   // the lamps land lit or dark at once, as after a `time`; drawn behind the menu
settings.watch(SETTINGS.SWEDISH_TIME, on => { dayPace.real = on; if (on) { dayPace.speed = 1; dayPace.running = true; setToUtc(dayClock, Date.now()); } else dayPace.running = settings.get(SETTINGS.CLOCK_RUNS); timeChanged(); });   // off: on from Swedish time now
// the hour and the clock are Swedish time's while it's on, as the menu shows by greying them out: `settings hour 19` and `settings reset` leave them be
settings.watch(SETTINGS.HOUR, hour => { if (settings.get(SETTINGS.SWEDISH_TIME)) return; dayPace.real = false; setHour(dayClock, hour); timeChanged(); });
settings.watch(SETTINGS.CLOCK_RUNS, on => { if (settings.get(SETTINGS.SWEDISH_TIME)) return; dayPace.real = false; dayPace.running = on; timeChanged(); });

await step(LoadPartId.GROUND_TEXTURE);
// ---------- ground texture (also feeds the minimap: src/game/render/ground-texture.ts) ----------
const ground = new GroundTexture(D, { coarse, maxTextureSize: gpu.maxTextureSize, maxAnisotropy, shore });
const { canvas: tex2d, texture, K, Px, Pz } = ground;

// ---------- terrain (its mesh, and the roads', buildings', streetscape's and trees': src/game/render/world-meshes.ts) ----------
const relief = lab.on('textures') ? await labLoad(import('./render/normal-tile')).then(m => m.groundRelief(BOUNDS, { coarse, maxAnisotropy })).catch(err => { console.warn('Lab: textures failed', err); return undefined; }) : undefined;   // awaited, so it's on the material before the toon copies are made
const terrainMesh = addTerrain(scene, heightfield, texture, relief);

await step(LoadPartId.ROADS);
// ---------- roads: crisp ribbons on the terrain + lookup grid + junction graph ----------
const roads = new RoadNetwork(D, heightfield, bridges), { lines: R } = roads;
const buildingFamilyByIndex = buildingFamilies(D);   // what each building is (a house, a farmhouse, a barn, …), for the two below
const outbuildingDoorsAt = outbuildingDoors(D, roads, buildingFamilyByIndex);   // the doors of the buildings that aren't houses (#1341), worked out once for their meshes, the shop signs and the wheelie bins
const houseStyleAt = houseStyles(D, roads, buildingFamilyByIndex);   // each house's style, which the canopy over its front door follows (#1651), for its mesh and the shop signs
// Hagabanan's motocross track (#117): flat dirt on the terrain, which the ground and the cars' speed read
const raceTrack = new RaceTrackIndex(D.rc ?? [], heightfield);
const hagaStart = D.rc?.[0] ? startSpot(D.rc[0]) : null;   // Hagabanan is the one raceway in the data: `go hagabanan`'s spot
// the dirt: vertex-coloured (its ruts and apron), double-sided so the earth under a jump is seen from below, and it casts and takes shadows, which show the lip
const trackMesh = raceTrackMesh(D.rc ?? [], { heightAt: (x, z) => raceTrack.heightAt(x, z), groundAt: (x, z) => heightfield.heightAt(x, z) }, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
trackMesh.castShadow = trackMesh.receiveShadow = true;
(trackMesh.material as THREE.Material).shadowSide = THREE.FrontSide;   // only the top faces go into the shadow map: both faces of a double-sided sheet would shadow itself
scene.add(trackMesh);
// Tallåsen's pitches, courts, gravel and asphalt, and the lines on them (#2530)
for (const [strips, layer] of [[TALLASEN_GROUND, { liftM: 0.03, order: 1 }], [TALLASEN_MARKINGS, { liftM: 0.045, order: 2 }]] as const) scene.add(groundStripMesh(strips, heightfield, layer));
let streetIndex: StreetscapeIndex | null = null;   // the streetscape's walkable height, built further down once the buildings and trees are known
// what people, cats and cars stand on: the road, or the curb, pavement or parking area above it
let floorAt: (x: number, z: number) => number | null = () => null;   // Skroten's workshop floor, set once its yard is laid out further down
const bareGroundAt = (x: number, z: number) => { const g = roads.groundAt(x, z), s = streetIndex && streetIndex.surfaceAt(x, z), k = raceTrack.surfaceAt(x, z); let top = s !== null && s > g ? s : g; if (k !== null && k > top) top = k; return top; };   // without the floors below
const groundAt = (x: number, z: number) => { const f = floorAt(x, z); return f !== null ? f : bareGroundAt(x, z); };
// someone or a car just moved from (x0, z0), `above` m over the ground there, kept off a jetty too high to step onto: wading beside it, its side stops them (src/world/decks.ts)
const offJetties = (o: { x: number; z: number }, x0: number, z0: number, above = 0) => jetties.onDeck(o.x, o.z) && jetties.keepOff(o, x0, z0, groundAt(x0, z0) + above);
const offDeck = (o: { x: number; z: number }, x0: number, z0: number, above = 0) => { const off = offJetties(o, x0, z0, above); return tower.near(o.x, o.z) && tower.keepOff(o, x0, z0, groundAt(x0, z0) + above) || off; };   // cars and people out of the diving tower's frame too (#2603); the loop keeps you out of it itself, before your floor
const roadRibbons = addRoadRibbons(scene, roads, heightfield, maxAnisotropy, bridges);

await step(LoadPartId.WATER);
// ---------- water: wet where the cut ground is under a lake's or river's level; surfaces, reeds and stones ----------
const water = new Water(D, roads, { bodies: waterBodies, ground: heightfield, decks: { onDeck: onDecks } }), inWater = water.inWater.bind(water);
const waterUnderJetties = new Water(D, roads, { bodies: waterBodies, ground: heightfield, decks: bridges });   // the lake under the jetties' planks, for Rapier's car, which meets the planks as boxes
const waterLevelAt = (x: number, z: number) => inWater(x, z) ? water.bodies.levelAt(x, z) : -Infinity;   // where the eyes keep above the water while you wade (first person, the weapons' aim)
const waterT1 = performance.now(), waterLook = addWater(scene, waterBodies, shore, heightfield, { sunDir: SUN_DIR, horizon: (scene.fog as THREE.FogExp2).color, coarse }), waterMeshMs = performance.now() - waterT1;
scene.add(...deckMeshes(SLATTSJON_JETTIES, jetties, hAt));   // the jetties' planks, floats and poles (#2602)

await step(LoadPartId.BUILDINGS);
// ---------- buildings (painted in Swedish house colours) + collision grid ----------
const buildings = new BuildingIndex(D), { footprints: bPolys } = buildings;
const collide = buildings.collide.bind(buildings);
buildings.addBarrier(bridges);   // the bridges' railings stop cars, people and cats as walls do (#238)
const yard = yardLayout(bPolys, hAt); for (const i of yard.passable) buildings.stopColliding(i);   // Skroten (src/game/skroten-yard.ts): its workshop becomes walls you can drive between
const salonRoomBox = salonRoom(heightfield);   // the hair salon at Torget 11 (#2924, src/world/salon.ts): its chairs, counter and basin in src/game/salon.ts, render/salon.ts
const pizzeriaRoomBox = pizzeriaRoom(heightfield);   // Nya Gondola by the main road (#133, src/world/pizzeria.ts), drawn in render/pizzeria.ts
const rooms: readonly Room[] = [salonRoomBox, pizzeriaRoomBox];   // the insides you walk into (src/world/rooms.ts): cut out of their houses, walls and doors as solids
for (const r of rooms) openRoom(buildings, r);
const roomFurniture = [...salonSolids(), ...pizzeriaSolids()];
for (const { p } of roomFurniture) buildings.addSolid(p);   // the salon's counter, basin, shelf, waiting chairs and closet, and the pizzeria's counter, oven, tables and machines, which you walk round, and Rapier's too
let salon: Salon | null = null;   // the barber chair, made with the character builder further down: while you sit in it, the loop stands you on its seat (playerGroundAt)
const playerGroundAt = (x: number, z: number) => salon?.floorAt(x, z) ?? groundAt(x, z);   // yours, on the barber chair's seat while you sit in it; nobody else's (src/game/salon.ts)
for (const p of yard.outlines) buildings.addSolid(p);   // its fence, workshop walls, hut, wrecks and heaps, before any car parks; solids, so crowds and cats don't take them for houses
for (const s of petrolStations) for (const { p } of s.solids) buildings.addSolid(p);   // the pumps' islands and the price signs
const landmarkStepAt = landmarkSteps(heightfield, bareGroundAt);   // a step only where it stands above the path or road beside the door
floorAt = (x, z) => roomFloorAt(rooms, x, z) ?? trainingFloorAt(x, z) ?? yardFloorAt(yard, x, z, hAt) ?? landmarkStepAt(x, z) ?? jetties.deckAt(x, z) ?? rockTopAt(x, z, hAt);   // everyone stands on the even floor of Skroten's workshop, on the steps at the church's doors, on the jetties, and on the training room's floor out past the village (sim/arena-stages.ts)
// the roofs you can stand on (#1526), drawn as the building meshes are; heights above the ground where you stand, as the player's are
// Slättsjön's diving tower (#2603): its two platforms are floors you stand on as on a roof; its ladder and the jetty's bathing ladders are climbed (loop.ts)
const tower = new DivingTower((x, z) => waterBodies.levelAt(x, z), groundAt);
const towerMesh = divingTowerMesh(tower.level), fadeTower = towerFade(towerMesh, tower.hides.bind(tower));   // see-through while it stands between the camera and you (#2775)
scene.add(towerMesh);
// the scaffold up the church tower's west face, the prickskytt mode's perch (src/game/sniper.ts): a railed platform you stand on as on a roof, and a ladder up to it from the churchyard (world/church-scaffold.ts)
const scaffold = new ChurchScaffold(heightfield);
const scaffoldMesh = churchScaffoldMesh(scaffold, heightfield), fadeScaffold = towerFade(scaffoldMesh, scaffold.hides.bind(scaffold));
scene.add(scaffoldMesh);
// what you stand on and climb off the ground but the roofs, the diving tower and the scaffold, as one for the loop, the camera and your floor; one list of ladders, so a ladder's place in it stays put
const standOns = { near: (x: number, z: number) => tower.near(x, z) || scaffold.near(x, z), keepOff: (o: { x: number; z: number }, x0: number, z0: number, feetY: number) => tower.keepOff(o, x0, z0, feetY) || scaffold.keepOff(o, x0, z0, feetY), ladders: [...tower.ladders, ...scaffold.ladders], topAt: (x: number, z: number) => Math.max(tower.topAt(x, z), scaffold.topAt(x, z)) };
const roofs = new Roofs(D, heightfield, buildings), roofsOnFoot = { aboveGround: (x: number, z: number) => { const t = Math.max(roofs.topAt(x, z), standOns.topAt(x, z)); return t === -Infinity ? t : t - groundAt(x, z); },   // no roof: no ground lookup
  edgeNear: (x: number, z: number, reach: number, out: RoofEdge) => { const e = roofs.edgeNear(x, z, reach, out); if (e) e.y -= groundAt(x, z); return e; } };
const landmarkByBuilding = landmarksByBuilding(D.b);   // the hand-built ones (src/world/landmarks.ts): several masses each, so roofs of their own
for (const [i, l] of landmarkByBuilding) roofs.setHeight(i, landmarkRoofAt(l, heightfield));
const graves = layoutGraves();   // the churchyard (src/world/churchyard.ts)
const standingSolids = [...landmarkSolids(), ...churchyardSolids(graves)];   // the timber stacks, the café tables, the churchyard's wall and stones: the Rapier car's world gets them too, at startRapier
for (const { p } of standingSolids) buildings.addSolid(p);
const litWindows = new LitWindows(), windowSpill = new WindowSpill(document);
// the glazed fronts of the buildings the POIs say are shops (#1342), from the data only; their houses get no door of their own. By
// building index, which a builder edit keeps: buildingsChanged refills the map and redraws the fronts where the houses now stand
const shopfrontByBuilding = new Map<number, Shopfront>();
const planShopfrontsOf = (b: WorldData['b']) => { const fronts = planShopfronts({ ...D, b }, heightfield, roads).filter(f => !landmarkByBuilding.has(f.building)); shopfrontByBuilding.clear(); for (const f of fronts) shopfrontByBuilding.set(f.building, f); return fronts; };
const shopfrontsAtLoad = planShopfrontsOf(D.b);
lightShopfronts(shopfrontsAtLoad, litWindows, windowSpill);   // before the houses, which make the panes' mesh
// the lamps' glass: one material for every furniture draw, so a draw rebuilt in build mode keeps the glass the street lights light
const lampGlass = new THREE.MeshLambertMaterial({ vertexColors: true });
addLandmarks(scene, { heightfield, litWindows, windowSpill, boardSeams: celShaded, graves, freeChurchModels: (await freeChurchModels) ?? { pingst: null, mission: null }, lampGlass, maxAnisotropy });   // with their own shop windows, before the houses for the same reason
freeChurchModels = null;   // their triangles are in the landmarks' mesh: the parsed models needn't stay for the visit
const houses = addBuildings(scene, D, heightfield, { rnd, pick, maxAnisotropy, addedKeys, skip: [SKROT_HALL, ...LANDMARKS.flatMap(l => l.at)], shopfronts: shopfrontByBuilding, noDoorAt: SAFEHOUSES.map(([, x, z]) => ({ x, z })), roads, outbuildingDoorsAt, houseStyleAt, flatWalls: celShaded, boardSeams: celShaded, toonWindows: celShaded, windowFramesM: celShaded ? (coarse ? WINDOW_FRAMES_COARSE_M : WINDOW_FRAMES_M) : 0, litWindows, windowSpill });   // rolls rnd() for the house colours, before any tree spot
let shopfrontMeshes = addShopfronts(scene, shopfrontsAtLoad, hAt);
const signsOn = (d: WorldData) => withSalonSign(withLandmarkSigns(planSigns(d, heightfield, roads, outbuildingDoorsAt, houseStyleAt), d.b, heightfield), d.poi, salonRoomBox);   // the landmarks have their own (src/world/landmark-signs.ts); the salon's over its window, in place of the one planned for the real salon
let signMeshes = addSigns(scene, signsOn(D), maxAnisotropy);   // generic shop signs (#798) on the buildings the POIs in D.poi say are shops, from the data only: no rnd()
const stationMeshes = addPetrolStations({ scene, stations: petrolStations, osmId: s => D.poi![s.poi].i, heightAt: hAt, maxAnisotropy });
const signedBuildings = new Set((D.poi ?? []).flatMap(p => (p.b === undefined ? [] : [p.b])));   // the buildings a sign can be on: buildingsChanged plans the signs again only when one of them changed

await step(LoadPartId.STREETS);
// ---------- trees: spruces and birches, each with its own shade, size and lean ----------
const TREE_M2_PER_TRY = 110, TREE_ROAD_CLEARANCE_M = 2.5;   // one try at a tree per this much of a wood's bounding box; no trunk closer to a road's edge
// the shooting range's clearing and its cart track are cut out of the forest (src/game/sim/shooting-range.ts), after the rolls, so the rest of the world's stay put
const forestSpots = clearOfRange(treeSpots(D, rnd, { squareMetresPerTry: TREE_M2_PER_TRY, minScale: 0.7, scaleSpread: 0.8, roads, roadClearanceM: TREE_ROAD_CLEARANCE_M }));

// ---------- streetscape: curbs, pavements, verges, crossings and parking from OSM, rules where OSM says nothing (#187) ----------
const DEBUG_PARAM = new URLSearchParams(location.search).get('debug');   // one view or several: ?debug=fps,coords (src/game/debug-view.ts)
const DEBUG_STREETSCAPE = showsDebugView(DEBUG_PARAM, DebugView.STREETSCAPE);   // ?debug=streetscape tints by evidence
const street = (function () {
  const t0 = performance.now(), sides = classifyStreetscape(D, roads, buildings, STREETSCAPE_OVERRIDES);
  // the plots (#401, further down) need the streets' sides, and the streetscape lowers the curb at their generated driveways
  const p0 = performance.now(), plotLayout = layoutPlots({ data: D, roads, buildings, fronts: withoutBareLandmarks(houseFronts(D, roads, () => true), D.b), inWater, frontEdgeM: (ri, side) => propertyLineM(sideSpecOf(sides[ri], side), R[ri].c) }), plotMs = performance.now() - p0;
  const driveways = plotLayout.flatMap(p => (p.driveway?.source === DrivewaySource.INFERRED && !p.driveway.joinsDriveway ? [{ ri: p.driveway.fromRi ?? p.ri, x: p.driveway.p[0], z: p.driveway.p[1], widthM: p.driveway.widthM }] : []));
  const layout = buildStreetscape({ data: D, roads, heightfield, buildings, water, sides, driveways, avoidTrees: forestSpots.filter((_, i) => i % 3 < 2), treeRoadClearanceM: TREE_ROAD_CLEARANCE_M });
  streetIndex = new StreetscapeIndex(layout, D, heightfield);
  const { meshes, tris } = addStreetscapeMeshes(scene, layout, D, heightfield, roadRibbons, DEBUG_STREETSCAPE, maxAnisotropy);
  return { layout, sides, meshes, tris, plotLayout, plotMs, ms: performance.now() - t0 - plotMs };
})();
// on a bridge its walkway or inside its railings; else the pavement's centre line where a side has one, else today's walking line on the shoulder
const walkOffset = (ri: number, side: number) => { const onBridge = bridges.walkOffsetM(ri); if (onBridge !== undefined) return onBridge; const sp = side < 0 ? street.sides[ri].left : street.sides[ri].right; return sidewalkCentreM(sp, R[ri].c) ?? ROAD_W[R[ri].c] / 2 + 0.8; };
// the bridges' walkways carry on the pavements they meet, and ramp down where there is none (#238)
bridges.fitWalkways(R, (ri, side) => (side < 0 ? street.sides[ri].left : street.sides[ri].right).sidewalk === 'present');
const bridgeMeshes = addBridges(scene, bridges, heightfield);
// the forests' trees and the street trees, with a soft shadow under each baked into the ground texture (the minimap shows them too)
let treeStanding = (_i: number) => true;   // whether tree i of allTreeSpots still stands: the trunks, made below, say once they are
const { spots: allTreeSpots, trees: drawnTrees } = addTrees(scene, forestSpots, street.layout.trees, heightfield, BOUNDS);   // every tree drawn, [x, z, scale, ...]: the street furniture keeps clear of them too
ground.bakeTreeShadows(allTreeSpots, blobTex());

await step(LoadPartId.VILLAGE);
// ---------- cars ----------
// the rules (driving, traffic, the parked cars) are in src/game/cars.ts; the meshes in src/game/render/car-meshes.ts
// the getters are read when they are used, so they can name things declared further down
const bodyMotion: BodyMotion = new BodyMotion(c => carMeshes.rideY(c as RenderedCar), c => calmMotion.matches && cockpit.inside && (c as RenderedCar) === game.pcar, c => liveRapierDrive()?.drives(c as RenderedCar) ?? false, (x, z) => surfaceUnder(x, z)); // carMeshes, calmMotion and cockpit are made below, before the first frame asks; the Rapier car sways with its body
// car lights (#304, src/game/car-lamps.ts): brake, reversing and dipped lights by day, hazards on a wreck, and full lights and a glow in the dark
// ?lights=on|off forces the dark or the day for the cars' lamps and the lit windows, never the street lamps, which the rules read; dark is lightLevel's, set once a frame in updateLights; the procedural lamps and the glow are updated in updateBodies, once traffic has moved, so the glow doesn't trail a frame behind
const lightsMode = lightsModeOf(dayQs.get('lights'));
let dark = 0;
const lamps = lampsOff(), noLamps = lampsOff(), lampsOf = (c: Car): LampState => lampState(c, c === garage.car ? SHOWROOM_DARK : dark, game.clockS, lamps), carGlow = new CarGlow({ scene, doc: document }), carBeams = new CarBeams({ scene, doc: document, groundAt }), carNeon = new CarNeon({ scene, doc: document, groundAt, calm: () => calmMotion.matches }), carHeadlight = new CarHeadlight(scene);   // the car on the lift shows its lamps as the showroom's dark at any hour, and its headlight lights nothing there, as the hour would change the room (#1878)
// his camo crosser (#1484): awaited, as a bike's model can be built before the first frame, and dressed as it is built
const kaparenBike = lab.on('characters') && playingAs === Playable.KAPAREN ? await labLoad(import('./render/kaparen-bike')).catch(err => { console.warn('Lab: characters failed', err); return null; }) : null;
const vehicleVisuals = new VehicleVisuals(coarse, (c, body) => {
  bodyMotion.addNode(c as RenderedCar, body);
  if (kaparenBike && (c as RenderedCar).T.twoWheel && body.parent) return kaparenBike.dressKaparenBike(body.parent, body, !coarse);
  return undefined;
}, c => lampsOf(c as RenderedCar), () => calmMotion.matches);
vehicleVisuals.countModels(loader.counter(LoadPartId.CAR_MODELS, CAR_MODELS_PART, CAR_MODELS_FAILED), loadingSimulation.models.delayMs || loadingSimulation.models.fails ? () => simulated(loadingSimulation.models) : undefined);   // each model the first time its kind of car comes near
// the motocross bike's rider, flight and lean (#299, src/game/render/bike-rider.ts); its getters name things declared further down
const bikeRider = new BikeRider({ person: () => player.mesh, ridden: () => (game.inCar && game.pcar && isRidden(game.pcar.T) ? meshed(game.pcar) : null), groundY: (c, at) => carMeshes.groundY(meshed(c), at), place: (c, at) => placeCar(meshed(c), 0, at), springs: c => bodyMotion.state(meshed(c)), bars: c => vehicleVisuals.steeringOf(meshed(c)), hidden: () => cockpit.inside, spaceHeld: () => !!input.keys.brake, wheelieHeld: () => !!input.keys.run, thrown: () => rider.down });
// the lakes' chop under the clouds' wind (?wind=from°,m/s), which the hire jetski rides (#2786): drawn only, on the frame's clock
const lakeWaves = new LakeWaves(parseCloudConfig(new URLSearchParams(location.search), coarse));
function waterSurfaceAt(x: number, z: number) { const level = waterBodies.levelAt(x, z); return Number.isNaN(level) ? groundAt(x, z) : level + lakeWaves.heightAt(x, z, performance.now() / 1000, waterBodies.lakeShoreDistance(x, z)); }
const hullShoreM = (x: number, z: number) => hullShoreDistance(waterBodies, x, z);
const carMeshes: CarMeshes = new CarMeshes({ scene, groundAt, normalAt, waterSurfaceAt, carGeo, sharesCarGeo, lampGeo, carMat: carMatFor, blob, barGeo, barMat, vehicleVisuals, bodyMotion, repainted: c => cockpit.reclip(c), bike: bikeRider });
const flakeWarmer = new FlakeWarmer({ renderer, scene, camera, standInGeo: carGeo, standInMat: carMatFor });   // compiles the metallic paint's shader while Skroten offers it
// the Rapier car: its chassis is a dynamic body in the shared world (rapier-drive.ts), and its model
// is placed with the body's own pose, live, while the logical Car lags a step. The model's forward is the body's backward
// (the body's +z is the car's forward, the model's −z): turned half a turn about y. Until the shared world is ready, the
// car runs on drive() as before
const _flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const _q = new THREE.Quaternion();
const _viewSize = new THREE.Vector2();   // the view's CSS size, as the loop last set it on resize: read from the renderer, not the canvas, so a frame forces no layout
let liftedCar: Car | null = null;   // the car whose wheels its Rapier body's springs move, to put them back once it has none
function placeCarMesh(c: Car, turn = 0, at?: Readonly<Pose>, wheels = false) {
  carMeshes.placeCar(c as RenderedCar, turn, at, wheels); // the turntable, the respray and the wheels, as for any car
  const pose = turn ? null : liveRapierDrive()?.drawnPose(c, loop.alpha); // a Rapier-driven car is drawn between its body's last two steps, as the camera follows it
  if (!pose) { if (c === liftedCar) { vehicleVisuals.liftWheels(meshed(c), null); liftedCar = null; } return; }
  if (liftedCar && liftedCar !== c) vehicleVisuals.liftWheels(meshed(liftedCar), null); // the body moved to another car: the last one's wheels go back
  vehicleVisuals.liftWheels(meshed(c), liveRapierDrive()?.wheelLifts(c, loop.alpha) ?? null); // each tyre on the road where its spring has it, under the body
  liftedCar = c;
  const { position: p, rotation: r } = pose;
  _q.set(r.x, r.y, r.z, r.w);
  const m = (c as RenderedCar).mesh;
  m.quaternion.copy(_q).multiply(_flip);
  m.position.set(p.x, p.y, p.z); // its body stands on the ground as drawn, and in water on the bed (PhysicsWorld.followDrivenGround)
}
const placeCar = placeCarMesh;
// every car has its meshes: addCar attaches them before the Fleet holds it, so the sim's Car is a RenderedCar here
const meshed = (c: Car) => c as RenderedCar;
// the car gets its meshes, then the Fleet holds it, so a car in the list always has them; the rolls keep their order: the model (its own stream), then the colour (rnd)
// assetId null: no model, and no roll of the model stream for one
function addCar(type: CarType, x: number, z: number, h: number, mode: CarMode, assetId: VehicleId | null | undefined = carMeshes.pickModel(type), colour?: string) {
  const T = specFor(type, vehicleDefinition(assetId ?? null));
  return fleet.add(carMeshes.attach(newCar(type, x, z, h, mode, T, colour ?? pick(newCarPaints(T)), assetId ?? null), assetId ?? undefined));
}
function rammedPolice(c: Car) { if (c === game.pcar && game.ramCool <= 0) { game.ramCool = 6; wanted.addStar(pickLine(WANTED_LINES) + ' Ramming a police car. That will not help.', RadioEvent.RAMMED); } }   // c hit a police car fast: a star, if c is yours, once in 6 s
function removeCar(c: Car) { if (c === liftedCar) liftedCar = null; liveRapierDrive()?.remove(c); carMeshes.detach(meshed(c)); fleet.remove(c); }
let boundaryIndex: BoundaryIndex | null = null;   // the hedges, fences and walls cars drive into, once the plots are laid out further down (#401)
// c hit o, or a wall, at `impact` m/s, touching at `at`: the damage, and what you hear and feel; the glass is heard breaking when the hit cracks it
function crashCar(c: Car, o: Car | null, impact: number, at: { x: number; z: number }) { const cracks = crackLevel(c.dmg) + (o ? crackLevel(o.dmg) : 0); crashes.crash(c, o, impact); impactSound.crash(c, o, impact, at, crackLevel(c.dmg) + (o ? crackLevel(o.dmg) : 0) > cracks); const mine = !game.inCar ? null : c === game.pcar ? c : o === game.pcar ? o : null; if (mine && !health.god && throwsRider(mine, impact)) throwOffBike(mine, impact); }   // a hard crash on the motocross throws you over the bars (thrown-rider.ts), whether you hit or a car hit you (the police's drive crashes them into you); in god mode you stay on, as on foot
const fleet: Fleet = new Fleet({ roads, buildings, water, shoreDistance: hullShoreM, bounds: BOUNDS, onTrack: (x, z) => raceTrack.onTrack(x, z), groundAt, canLaunch: (x, z) => raceTrack.launchAt(x, z), offDeck, rnd, paceRnd: makeRnd(4117), pick, addCar: (t, x, z, h, m, model, colour) => addCar(t, x, z, h, m, model as VehicleId | null | undefined, colour), placeCar: c => loop.placeAfterSteps(c), crash: crashCar,
  canPark: (x, z) => streetIndex!.surfaceAt(x, z) === null,   // streetIndex is built before parkCars runs
  boundariesTouching: (x, z, r) => boundaryIndex?.touching(x, z, r) ?? 0,
  rammed: c => rammedPolice(c),
  get player() { return player; }, get riding() { return !!game.ride; }, get inCar() { return game.inCar; }, offFirst: () => actions.offFirst, get walkers() { return crowd.npcs; } });   // traffic stops for the pedestrians in its path (the crowd is declared further down)
const cars = fleet.cars as RenderedCar[], drive = fleet.drive.bind(fleet), advance = fleet.advance.bind(fleet), spawnTraffic = fleet.spawnTraffic.bind(fleet), updateTraffic = fleet.updateTraffic.bind(fleet);
// what ?vehicle= takes: not a floating type, which would be aground in the stall at Torget, nor the bus, which nobody gets in (#194); the Volvo stands there instead
const stallVehicles = VEHICLES.filter(v => canBeDriven(specFor(v.archetype)) && specFor(v.archetype).locomotion !== Locomotion.WATER);
const selectedVehicle = stallVehicles.find(v => v.id === new URLSearchParams(location.search).get('vehicle'));
// in dev mode, uncaught errors show over the game (a phone has no devtools), and the console's fps or ?debug=fps shows frame times (src/game/presentation/debug-overlay.ts)
const DEBUG_FPS = showsDebugView(DEBUG_PARAM, DebugView.FPS); // ?debug=fps shows the frame times from the start
if (DEBUG_FPS && !DEV) console.warn('?debug=fps works in dev mode only: add ?dev');
// where each frame's time goes, section by section (src/game/sim/perf.ts, #359): measured in dev mode only, so a player's frames pay nothing
const perf = new Perf(() => performance.now(), DEV);
const debugOverlay = DEV ? new DebugOverlay($('stage'), __BUILD__, { shown: DEBUG_FPS, renderer: drawnWith, canvas, pixelRatio: () => renderer.getPixelRatio(), clipboard: navigator.clipboard, perf }) : null;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
// gameplay numbers (#217): the cars' are in the registry so far. In dev mode, ?tune=driving.grip:8,vehicle.volvo.top-speed:45
// overrides them at load, and the console's tune set, get, list and reset change them while you play (#357)
const tunables = new Tunables();
registerCarTunables(tunables);
registerCharacterTunables(tunables, { conny: worn[Item.RAKETEN] >= 1, lillebror: worn[Item.DOJORNA] >= 1, cloak: hasPower(Move.INVISIBILITY) });   // character.*: the box person's hop, and the moves of the characters who have their own (#1527)
registerPhysicsTunables(tunables);   // physics.*: gravity and the street furniture's join and respawn distances (#54)
registerArenaTunables(tunables);   // arena.*: the Halmgubbar's health
registerPotatoTunables(tunables);   // potato.*: het potatis's rules, which a mode can change (src/game/hot-potato.ts)
registerRapierDriveTunables(tunables);   // physics.drive.*: the Rapier car's numbers (#787)
registerEngineTunables(tunables);    // engine.*: how hard the engine's sound works at a pull and a cruise (sim/sounds/revs.ts)
// feel.*: the weapons' kick, puff and punch when you fire (src/game/sim/gun-feel.ts), and the minigun's spin-up: before
// ?tune= is applied just below, once, which would refuse keys registered after it as unknown
registerGunFeelTunables(tunables);
registerMinigunTunables(tunables);
const tuneParam = new URLSearchParams(location.search).get('tune');
if (tuneParam && !DEV) console.warn('?tune= works in dev mode only: add ?dev');
else for (const err of tunables.override(tuneParam ?? '')) console.warn('?tune=', err);
let displayCar: RenderedCar | null = null;
const BIKE_CLEAR_M = 7;   // the bike's gap to every other car at the start: the smallest the smoke test allows (#409)
function carName(c: Car) { return vehicleVisuals.definition(meshed(c))?.name || c.T.name; }
// the car parked by Torget, next to where you start; first, so the parked cars and traffic keep clear of it (#409)
(function () { const o = { x: START_STALL.x, z: START_STALL.z }; collide(o, 2.6); displayCar = addCar(selectedVehicle?.archetype || 'volvo', o.x, o.z, START_STALL.h, CarMode.PARKED, selectedVehicle?.id ?? 'volvo240'); })();
fleet.parkCars();   // parked cars along streets and driveways
for (let i = 0; i < 18; i++) spawnTraffic(null);
// the first spot spiralling out from (x, z) that is BIKE_CLEAR_M from every car
function clearSpot(x: number, z: number) { const clear = (o: { x: number; z: number }) => cars.every(c => Math.hypot(c.x - o.x, c.z - o.z) >= BIKE_CLEAR_M); let o = { x, z }; for (let r = 0; r < 40 && !clear(o); r++) { const a = r * 2.4, d = 4 + r; o = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; collide(o, 1.5); } collide(o, 1.5); return o; }
(function () { const o = clearSpot(HOME.x - 3, HOME.z + 4); addCar('crosser', o.x, o.z, 0.6, CarMode.PARKED, 'husqvarna-250cr', specFor('crosser').cols[0]); })(); // a motocross bike to take, by Torget (#299), in the Husqvarna's model; parked after the others, and with no model or colour roll, so the village's cars fall as they did without it
(function () { const o = clearSpot(HOME.x + 6, HOME.z + 5); addCar('flakmoped', o.x, o.z, 2.3, CarMode.PARKED, 'mcb-1189', specFor('flakmoped').cols[0]); })(); // the cargo moped to take, by Torget, after the bike for the same reasons
// the camping's hire jetski, moored off its bathing shore on Slättsjön (#2786): yours to take, no star, and never taken away
// as an abandoned car is: `go vattenskoter` brings it back to its mooring from wherever you left it
const hireJetski = addCar('jetski', JETSKI_MOORING.x, JETSKI_MOORING.z, JETSKI_MOORING.h, CarMode.PARKED, 'jetski', specFor('jetski').cols[0]); hireJetski.keeper = Keeper.PLAYER;
function mooredJetski() { const c = hireJetski; if (c === game.pcar || c.mode === CarMode.REMOTE) return; Object.assign(c, JETSKI_MOORING); c.vh = c.h; c.v = c.slip = c.thr = c.st = c.yr = c.dmg = 0; c.mode = CarMode.PARKED; placeCar(meshed(c)); }
// Länstrafiken's bus, on line 364 to Sävsjö (#194), at its stop at Vrigstad busstation, a service road no traffic takes, its doors towards the shelter; nobody gets in it (hasSeat in actions.ts)
const BUS_DOOR_FROM_NOSE_M = 1.2;   // the coach's front door, just behind its windscreen (by eye: the model doesn't say)
const GO_BUS_SIDE_M = 0.6, GO_BUS_AHEAD_M = 5;   // go busstation: you stand this far out to the bus's right (m), on the shelter's side of its door line, and this far ahead of the front door, so the camera behind you clears the shelter
const BUS_BAY = busBay(mapped, BUSSTATION_STOP_OSM);   // by the mapped shelter, heading west along Värdshusvägen (#3057)
// its front door square in front of the shelter, its side BUS_BAY_GAP_M out from it; (sin h, -cos h) is ahead, (cos h, sin h) its right
const busAt = BUS_BAY && (({ x, z, h }, { lengthM, widthM }) => { const back = lengthM / 2 - BUS_DOOR_FROM_NOSE_M, out = widthM / 2; return { x: x - Math.sin(h) * back - Math.cos(h) * out, z: z + Math.cos(h) * back - Math.sin(h) * out, h }; })(BUS_BAY, specFor('buss'));
if (busAt) addCar('buss', busAt.x, busAt.z, busAt.h, CarMode.PARKED, 'jlt-coach', specFor('buss').cols[0]);
// Skroten's cars for sale (src/game/skroten.ts): real cars on its lot, in the paint the yard gave them; only the tractor rolls, once, for its model
for (const s of petrolStations.slice(0, 1)) { const { x, z, h } = pumpSpot(s); addCar('epa', x, z, h, CarMode.PARKED, 'duett-epa', '#8a1f1f'); }   // an EPA at a pump of the main station, by Jönköpingsvägen (#798), for you to take: its model and colour given, so it rolls nothing
fleet.parkForSale(carsForSale(yard.forSale, id => CIVILIAN_CAR_TYPES.get(id)));

// ---------- camera: follows you, shakes on a crash; the sun and sky follow it (src/game/render/camera-rig.ts) ----------
// the getters are read every frame, so they can name things declared further down
const dmgRnd = makeRnd(808);                   // own stream for the shake and the smoke puffs, which roll every frame
// the radio-controlled toys (#703), declared here as the camera, the loop, E and the prompt read it; made near the end
let rc: RcLab | null = null;
let toyLock: ((out: LockTarget) => boolean) | null = null;   // what an RC helicopter's homing missile would lock onto now, written to out
// with ?lab=multiplayer too, each player in a room steers their own set, and sees the others' (src/game/net/toys.ts): the
// others' are drawn by rcOthers, made with the lab's code below; the session reaches both through rcRoom
let rcOthers: RemoteToys | null = null;
let rcHitTick: ((ammo: AmmoId, at: { x: number; y: number; z: number }) => void) | null = null;   // flashes the plane's aim cross when one of its shots hits another player's plane at `at`, and sounds the hit there
const rcRoom: ToyRoom = { local: () => (rc?.lent ? rc.toys : null), seat: n => { if (rc) rc.stand = n; }, show: (id, t, at) => rcOthers?.show(id, t, at), remove: id => rcOthers?.remove(id), struck: (ammo, gun, hits, seed, damages) => rc?.struck(ammo, gun, hits, seed, damages) ?? false, toast: line => toast(line, 4) };
const cameraRig = new CameraRig({ camera, sun, skyDome, game, view, rideView: () => actions.rideControl?.view ?? null, get toy() { return rc?.camera ?? null; }, roofTopAt: (x, z) => roofs.topAt(x, z), ceilingAt: stationMeshes.ceilingAt, slopeOver: (px, py, pz, cx, cz, clear) => jetties.slopeOver(px, py, pz, cx, cz, clear), waterLevelAt, get swimming() { return !!player.swimming; }, get bodySizeK() { return bodySizeK(); }, towerTopAt: standOns.topAt, roomAt: (x, z, y, marginM) => roomAt(rooms, x, z, y, marginM), get dragging() { return input.dragging; }, get inside() { return !!places.inside; },
  groundAt, heightAt: (x, z) => trainingFloorAt(x, z) ?? hAt(x, z), rnd: dmgRnd, calmMotion, get sunIntensity() { return daylight.sunIntensity; },
  get showroom() { return inGarage(); }, get showroomPitch() { return garage.pitchGoal; }, get showroomCar() { return showroom.size; }, get posing() { return lookBuilder.isOpen; }, get shot() { return salon?.seated ? salonMeshes.chairShot : null; } });   // the camera circles the car while the garage is open, fitted to its size
const shake = cameraRig.shake;
// the ISO 800 grain (src/game/presentation/) runs faster while the camera moves; it compares with the camera last frame
const grainPos = new THREE.Vector3(), grainQuat = new THREE.Quaternion();
// the driver's view (#473): V in a car, or zooming in past the closest camera, puts the camera in the driver's seat, after the rig has placed it
const cockpit = new Cockpit({ camera, game, view, profiles: { ...PROFILES, traktor: TRACTOR_CAB }, renderer, clipGroup: gpu.clipGroup, doc: document, get hour() { return hourOf(dayClock); }, repaint: c => vehicleVisuals.paint(c, c.color), modelCab: c => { const d = vehicleVisuals.definition(c); return d && 'cab' in d ? d.cab : undefined; } });
// getting into a car and out of it, drawn: the driver's door swings and your body climbs through it (#548); not the bike, which has its own, nor the tractor's high cab
const carEntry = new CarEntry({ person: () => player.mesh, driven: () => (game.inCar && game.pcar && !isRidden(game.pcar.T) && game.pcar.type !== 'traktor' ? meshed(game.pcar) : null), steppedOutOf: () => (game.lastCar ? meshed(game.lastCar) : null), body: c => cockpit.bodyOf(c), cabin: (c, body) => cockpit.cabinOf(c, body), widthM: c => (vehicleVisuals.visibleModel(c) ? vehicleVisuals.definition(c)?.width : undefined) ?? c.T.widthM, fitKey: (c, body) => (body === c.body ? 'box:' + c.type : (vehicleVisuals.definition(c)?.id ?? c.type)), outline: c => vehicleVisuals.doorOf(c), near: () => { const c = game.ride ? null : nearestCar(); return c ? meshed(c) : null; }, driverView: () => cockpit.inside || cockpit.viewOn, calm: () => calmMotion.matches });
// sunlight streaks and the sun disc (#212, src/game/render/sun-streaks.ts): the day cycle's direct light times the clouds' shade; ?sunrays=off leaves them out
const sunStreaks = dayQs.get('sunrays') === SunraysSetting.OFF ? null : new SunStreaks({ sunDir: SUN_DIR });
if (sunStreaks) scene.add(sunStreaks.object);
function placeCamera(T: { x: number; z: number }, now: number, dt: number) { if (buildMode.active) { gunView.update(camera, false, null, 0); fadeTower(camera.position, null, Infinity); fadeScaffold(camera.position, null, Infinity); return; } // the editor camera is the builder's (build-mode.ts), not the player's; the diving tower solid at once, as build mode pauses the game (dt 0)
  cameraRig.update(T, now, dt); cockpit.update(inGarage()); firstPerson.update(); cameraRig.fitNearToRoom(); pickadoll.aimCamera(); gunView.update(camera, firstPerson.on && !pickadoll.scoped && !gunBench.bench.isOpen, gunInHand, pickadoll.gunKickRad, pickadoll.aimShare);   // the weapons' over-the-shoulder aim, last: it wins while you aim (declared at the end)
  salonMeshes.update(camera.position, inRoom(salonRoomBox, camera.position.x, camera.position.z, camera.position.y)); pizzeriaMeshes.update(camera.position, inRoom(pizzeriaRoomBox, camera.position.x, camera.position.z, camera.position.y));   // the salon's and the pizzeria's rooms near the camera, and each one's light (and the salon's mirror) while the camera is in it
  gunBench.update(camera);   // the range's gun bench: while it's open, the camera close on the gun in its vise, after the rest
  fadeTower(camera.position, game.ride || firstPerson.on ? null : player.mesh.position, dt); fadeScaffold(camera.position, game.ride || firstPerson.on ? null : player.mesh.position, dt);   // once the camera is where it ends up
  houses.frames?.update(camera.position.x, camera.position.z);   // the toon style's 3D window frames near the camera (#413); a builder edit replaces them
  gardens.draw?.update(camera.position.x, camera.position.z);   // the ones near you
  vegetation.draw.update(camera.position.x, camera.position.z);   // each chunk of town trees and bank greenery at its level of detail
  plots.draw.update(camera.position.x, camera.position.z);   // the fields' stone walls, stone by stone near the camera (#305)
  sunStreaks?.update(camera, sky.sun * skyDome.sunFactor, skyDome.sunShade, sun.color);
  if (filmGrain.enabled) { filmGrain.setMoving(cameraMoved(grainPos, grainQuat, camera.position, camera.quaternion)); grainPos.copy(camera.position); grainQuat.copy(camera.quaternion); } }

// ---------- drift effects: sparks at the rear wheels, a flame while boosting, skid marks, tyre smoke (src/game/render/drift-fx.ts) ----------
const puffs = new PuffPool(scene); // one ring of smoke puffs for the tyres and the damaged bonnets (src/game/render/puffs.ts)
const driftFx = new DriftFx({ scene, groundAt, profiles: PROFILES, turboAt: TURBO_AT, puffs, doc: document, dark: () => dark, glow: () => settings.get(SETTINGS.EFFECT_GLOW) }), jetskiSpray = new JetskiSpray({ puffs, surfaceAt: waterSurfaceAt, shoreDistance: hullShoreM });
const updateDriftFx = (dt: number, c: Car | null, at: Readonly<Pose>) => { driftFx.update(dt, c && c.T.locomotion !== Locomotion.WATER ? c : null, at); jetskiSpray.update(dt, c, at); };   // the jetski's spray rides the same per-frame call (#2786); a hull lays no tyre marks

// ---------- pedestrians: walk the streets and footpaths, now and then stop for a while (src/game/pedestrians.ts) ----------
const youRaggar = () => (game.inCar && game.pcar ? raggarOf(game.pcar) : 0);   // the Raggarpoäng of the car you drive, 0 on foot: people and police notice a loud car (sim/raggar.ts)
const speech = new Speech({ said: s => hud.say(s.line.sv, { who: s.speaker.kind === SpeakerKind.PASTORN ? CHARACTERS[NamedCharacter.PASTORN].name + ' says: ' : s.asked ? 'They say: ' : 'Someone says: ', lang: 'sv' }) });   // who says what just now (sim/speech.ts, #213): a screen reader hears each line once, as it is said, who says it and in a Swedish voice
// the getters are read when the pedestrians use them, so they can name things declared further down
const crowd = new Crowd({ speech, roads, buildings, labels: D.labels, walkOffset, coarse, get hour() { return hourOf(dayClock); }, rnd, pick, advance, cars,
  get dark() { return streetLamps.dark; }, lightAt: (x, z) => lightAt(x, z, streetLamps), inWater, offDeck, wayOver: (from, to, out) => jetties.wayOver(from, to, out), waterDepthAt: (x, z) => Math.max(0, waterLevelAt(x, z) - groundAt(x, z)),   // people hurry home after dark, and don't stand about in it
  get player() { return player; }, get riding() { return !!game.ride; }, get rideRadiusM() { return actions.rideControl?.radiusM ?? null; }, get raggar() { return youRaggar(); }, get hit() { return knockOver; },
  get outOfReach() { return !game.started || !!places.inside || game.titleCardT > 0; }, get emptied(): boolean { return arena.on || sniper.on; }, toast, sayLater: line => loop.sayLater(line),
  shove: shovePlayer });
const updateNpcs = (T: { x: number; z: number }, dt: number) => { crowd.update(T, dt); pickadoll.stepStumbles(dt); if (game.ride) melee.stop(); else melee.step(dt); };   // the weapons' stumbles move on the crowd's steps (declared at the end)
const crowdInstances = new InstancedCrowd({ scene, plan: BOX_PERSON, max: NPC_MAX, material: paintMat, boxGeo, blob: blobParts });   // the crowd as instances (#859), which the ink pass outlines
const swimmerInstances = new InstancedCrowd({ scene, plan: SWIMMER, max: BATHERS_MAX + 4, material: paintMat, boxGeo, blob: blobParts });   // Slättsjöbadet's bathers in swimwear (#2602), and a few on their way home: no draw calls while nobody wears it
const batherMeshes = new BatherMeshes({ scene, groundAt, crowd, now: () => loop.drawnS, calmMotion });   // their towels and their volleyball
const npcMeshes = new PedestrianMeshes({ scene, groundAt, personParts, crowd, instanced: crowdInstances, swimwear: { instanced: swimmerInstances, parts: swimmerParts, poses: batherMeshes } }); // drawn once a frame, between the crowd's steps

// ---------- ragdolls: people your car knocks over fly and tumble, get up again, and cost you a star (src/game/ragdolls.ts) ----------
// the getter and the star are read when someone is hit, so they can name things declared further down
const ragdolls = new Ragdolls({ world: { groundAt, collide }, crowd, coarse, get pcar() { return game.inCar ? game.pcar : null; },
  // with witnesses, only someone who saw or heard it calls, and every knock-down is a deed: Deeds makes a run of them one crime, so an unseen one doesn't hide the next
  knockedDown: n => {
    if (donuts?.onLot) return false;   // lab donuts: nobody calls the police over a donut that went wide
    if (witnessLab?.knockedByShot(n)) return false;   // your shot floored them: its victim reports the shot, or it was on the range's firing line or in the arena, where shooting is free
    const seers = witnessesSee();
    if (seers) { if (!seers.deed(DeedKind.KNOCK_DOWN) && !hud.toasting) toast(NOBODY_NOTICED); return false; }   // said once, not again for each person a car goes through
    wanted.addStar('”Aj! Va gör du?!” Someone calls the police.');
    return true;
  }, downedByYou: (n, at) => drops.downedByYou(n, at),   // what someone you knock out drops (src/game/drops.ts), declared further down
  jolted: (_n, x, z, v, line) => { impactSound.knockDown(x, z, v); if (line) toast(quoted(line)); }, get hearer() { return game.ride ?? player; }, get toasting() { return hud.toasting; } });   // someone down kicked, hit or shot again (#2909): a thump where the body lies, and now and then a grumble
// the crowd's hit: someone knocked over is heard, with a thump as hard as the car hit them (src/game/audio/impact-sound.ts)
const knockOver: Ragdolls['hit'] = (n, car) => { const down = ragdolls.hit(n, car); if (down) impactSound.knockDown(n.x, n.z, game.pcar?.v ?? 0); return down; };
const ragdollMeshes = new RagdollMeshes({ scene, groundAt, geoCache, boxGeo, paintMat, blob, ragdolls, meshOf: n => npcMeshes.meshOf(n) });

// ---------- cats: lounge by the house walls, wander a little, bolt from cars and running feet (src/game/cats.ts) ----------
// the getters are read when the cats use them, so they can name things declared further down
const colony: CatColony = new CatColony({ buildings, inWater, groundAt, deckAt: (x, z) => bridges.deckAt(x, z), bounds: BOUNDS, coarse, cars, toast,
  get player() { return player; }, get keys() { return keys; }, get joy() { return joy; }, get plateOpen() { return !kmenu.hidden; }, get riding() { return !!game.ride; }, get pcar() { return game.pcar; }, get inside() { return places.inside; },
  useTreat() { if (!take(game.inventory, CAT_TREAT.id)) return false; inventoryChanged(CAT_TREAT.id); return true; }, get hasTreat() { return treatsOf(game.inventory) > 0; }, petted: (k, ready) => kioskCatMenus.petted(k, ready), scratched() { hurtPlayer(CAT_SCRATCH_HP); },
  get dog() { return yardDog.dog; }, get dark() { return streetLamps.dark; }, view, heart: k => showHeart(k), get handsFree() { return game.inventory.held === null; }, freeHands() { const was = stowUnlessWeapon(game.inventory); if (was) inventoryChanged(was); return game.inventory.held === null; } });   // Bulten, the street lamps and the hearts are made further down; the cats only read them once the game runs
const { cats } = colony, updateCats = (T: { x: number; z: number }, dt: number) => { colony.update(T, dt); const w = colony.wand; if (w && player.emote) colony.endWand(); else if (w) player.h = w.heading; const p = colony.petting; if (p && (player.speed > 0 || player.y > player.floor || player.emote || melee.swing || isDown(knockdown) || game.titleCardT > 0)) colony.endPet(); else if (p && !(p.landed && p.cat.speed)) player.h = Math.atan2(p.cat.x - player.x, -(p.cat.z - player.z)); },   // playing with the wand, you face the way you hold it out; an emote (the console's) needs the hand, and puts it away. Petting a cat (#2670), you face it as it comes, not after it as it bolts; moving, jumping, an emote, a shove or kick, a knock-out or Gripen! call it off, as they end an emote
  catFirst = colony.catFirst.bind(colony), nearCat = colony.nearest.bind(colony);
const catMeshes = new CatMeshes({ scene, groundAt, geoCache, boxGeo, paintMat, blob, colony, carMesh: c => meshed(c as Car).mesh, get player() { return player; }, playerSize: () => player.mesh.scale.y });

// ---------- crashes: what you say and feel when you hit something, and what you say to your cat riding along (src/game/crashes.ts) ----------
const crashes = new Crashes({ game, colony, get viewer() { return camera.position; }, toast, hurtPlayer, get god() { return health.god; }, shake, crashed: (at, impact) => { onlookers.crashed(at, impact); noises.raise(at.x, at.z, NOISE_RADIUS_M[NoiseKind.CRASH], NoiseKind.CRASH, NoiseSource.PLAYER); } });
const { pickLine } = crashes;

// ---------- your pets: P (or the Pets button) calls them, sends them home or sets them free (src/game/pets.ts) ----------
// small menus on one plate (the kiosk, a cat, your pets, naming a pet: src/game/menu.ts)
// the getters are read when the plate uses them, so they can name things declared further down
const kmenu = $('kmenu');
// what is open over the game, and who sees a key first: the console, the pause menu, the plate and the garage register (src/game/panels.svelte.ts)
const panels: Panels = new Panels({ get cursor() { return input; } });
const menuPlate: MenuPlate = new MenuPlate({ kmenu, canvas, doc: document, panels, get hasPets() { return !!colony.owned; }, openPets: () => openPets(), toast });
const { openMenu, closeMenu, openRename } = menuPlate;
// the getter is read when a pet is called, so it can name things declared further down
const pets = new Pets({ colony, button: $('pets'), openMenu, openRename, esc, get caller() { return game.ride ?? player; }, get riding() { return !!game.ride; }, offFirst: () => actions.offFirst, showHeart: cat => showHeart(cat) });
const openPets = pets.open.bind(pets), drawPets = pets.draw.bind(pets);
// ---------- the adopt heart: hovers over a stray once it has had a good pet, a third fuller for each good pet in a row (src/game/render/adopt-heart.ts) ----------
const adoptHearts = new AdoptHearts({ scene, colony, meshOf: k => catMeshes.meshOf(k) }), showHeart = adoptHearts.show.bind(adoptHearts), drawHearts = adoptHearts.update.bind(adoptHearts);
$('pets').addEventListener('click', () => { if (menuPlate.menuKind === 'pets') closeMenu(); else openPets(); canvas.focus(); });   // from the kiosk or adopt menu too
// the counts the menu's Play tab shows (#1471), kept as they change: they were HUD plates
const playCounts = new PlayCounts();
function drawTreats() { playCounts.treats = treatsOf(game.inventory); }
// after anything changed what you own or hold: the bag shows every item; Play's treat count shows once you have had treats, so only they set it
function stowTool() { const was = stowForCar(items, game.inventory); if (was) inventoryChanged(was); }   // a gun stays in your hands
function stowAll() { const was = stow(game.inventory); if (was) inventoryChanged(was); }   // on a horse (lab horses) a gun goes too: your hands are on the reins
function inventoryChanged(id: string) { if (id === CAT_TREAT.id) drawTreats(); pickadoll.ownedChanged(); inventoryScreen.refresh(); }   // a weapon given: the wheel and the weapon HUD follow

// ---------- player (walking, jumping, getting out: src/game/player.ts) ----------
const kaparen = lab.on('characters') && playingAs === Playable.KAPAREN ? kaparenParts(true) : null;   // ?character=kaparen plays as Kaparen (#1484); ?wear= puts items on his
const player = { x: HOME.x, z: HOME.z, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0, swimming: false, crouched: false, emote: null as Emoting['emote'], mesh: connyBody ? connyParts(true) : lillebrorBody ? lillebrorParts(true) : kaparen ?? playerPerson() };   // y: metres above the ground; floor: how high what you stand on is (#451)
// what you wear, drawn on you: the rocket, the sneakers, the bracelet (docs/plans/powers.md). Made here, before the first
// frame, as the toon style inks a mesh the first time it draws it; imported statically for the same reason
const wornItems = Object.values(worn).some(tier => tier > 0) ? new WornItems(player.mesh, worn, true) : null;
collide(player, 0.6); scene.add(player.mesh);
const knockdown = newKnockdown(), rock = newRock();   // you knocked flat on foot (src/game/sim/knockdown.ts): knockPlayer floors you, the loop keeps you down
const rider = new ThrownRider({ groundAt, collide }, makeRnd(1447));   // you thrown off the bike as a ragdoll (src/game/thrown-rider.ts): the loop steps and draws it
// off the bike where it crashed, on foot as far as the rest of the game knows, while the ragdoll flies; the bike stays yours to get back on
function throwOffBike(c: Car, impact: number) { rider.throwOff(c, impact, player.mesh.scale.y); actions.leaveCar(); game.lastCar = c; standAt(player, c.x, c.z); player.emote = null; }
const playerPose = new PlayerPose(player.mesh, calmMotion);   // walking, jumping, swimming and emotes (src/game/render/player-pose.ts)
// why you can't start an emote now (src/game/emotes.ts), or null: the states the loop stops one in, and wading, where sit would sink your head
function whyCantEmote(): EmoteRefusal | null { return game.ride ? { code: EMOTE_REFUSAL.IN_CAR, text: actions.offFirst } : places.inside ? { code: EMOTE_REFUSAL.INDOORS, text: 'Come out of the house first.' } : player.floor === 0 && inWater(player.x, player.z) ? { code: EMOTE_REFUSAL.IN_WATER, text: 'Not in the water.' } : game.titleCardT > 0 || player.y > player.floor ? { code: EMOTE_REFUSAL.NOT_NOW, text: 'Not now.' } : null; }   // in the air; standing on a car is fine, in the lake too (#451)
const jumpOk = () => !game.ride && !places.inside && game.titleCardT <= 0 && !panels.screenOpen;   // queue only where a jump can start, so a press inside a safehouse, under Gripen! or behind a screen (a workshop's) can't fire as it ends
const health = newHealth();
const stamina = newStamina();   // how long you can still swim in deep water (#92): the loop runs it down, Actions.drowned fills it
const wallet = newWallet();
// ---------- noises: what NPCs hear, muffled by the houses between (src/game/sim/senses.ts) ----------
const noises = new Noises((ax, az, bx, bz, max) => buildings.crossings(ax, az, bx, bz, max));
const youHeard: YouHeard = { x: 0, z: 0, onFoot: false, speed: 0, honking: false };   // stepped once the loop is made, further down
const seeThrough = (prop: number) => !!rapierLab?.seeThrough(prop);   // a picket or chain-link fence panel, which sight passes through
const sightLine = physicsClearLine(() => rapierLab?.world ?? null, () => (game.inCar ? game.pcar : null), () => senseDebug.rayLog, seeThrough);   // the line of sight to you: the car you drive is what is seen, not cover, and a picket or chain-link fence is seen through; ?debug=senses logs each ray
const youAsSeen = (out: SightTarget) => { const o = game.ride ?? player; out.x = o.x; out.z = o.z; out.baseY = groundAt(o.x, o.z) + youLift(); out.pose = game.inCar ? SightPose.IN_CAR : SightPose.STANDING; return out; };   // you, as those who look at you see you
let witnessRings: WitnessHud | null = null;   // its caller rings and lines, made with it
let witnessLab: WitnessLab | null = null;   // who sees and hears a crime, and calls (made further down)
const witnessesSee = () => (rapierLab?.world ? witnessLab : null);   // the witnesses, once the physics world they see through has loaded: before it, or if it failed, a crime costs what it did without them
const policeClearLine = lab.on('heist') ? sightLine : undefined;   // the police see you, for the chase and the heist's patrols (lab heist): not yet in every chase, where a car that loses you parks at your last known spot for good (#1727)
const youLift = () => (game.inCar ? (game.pcar?.air ?? 0) : player.y);   // how high above the ground you are, for those who look at you: a roof, a jump
const policeLift = () => seenLiftM(youLift(), player);   // the police, chasing or patrolling, look lower while you crouch (#2736)
// the police radio (src/game/sim/police-radio.ts): a line in local Swedish with the chase's messages, naming the street
// you're on as the street sign does (the road under you, RoadNetwork.ON_ROAD_M), or none off the roads
const policeRadio = new PoliceRadio();
function radioSays(e: RadioEvent) { const T = game.pcar ?? player, n = roads.nearestRoad(T.x, T.z), said = policeRadio.line(e, n.ri >= 0 && n.d < RoadNetwork.ON_ROAD_M ? R[n.ri].n || null : null); if (said) sounds.play(SOUND.RADIO_SQUELCH); return said; }   // the radio keys as its line shows (#1924)
const _openAt = { x: 0, z: 0 };   // openGround's circle, which collide pushes out of what it hits
function openGround(x: number, z: number) { if (inWater(x, z)) return false; if ((boundaryIndex?.touching(x, z, 1.2) ?? 0) & ((1 << BoundaryKind.WALL) | (1 << BoundaryKind.FIELD_WALL))) return false; _openAt.x = x; _openAt.z = z; return !collide(_openAt, 1.2); }   // a car could drive here, not over a stone wall: where a roadblock stands and the way round it (police.ts, #2764)
const wanted: Wanted = new Wanted({ roads, rnd, pick, removeCar, drive, toast, radio: radioSays, openGround,
  isClear: (x, z) => fleet.isClear(x, z), spawnCar: (x, z, h) => addCar('polis', x, z, h, CarMode.POLICE),
  drawStars: () => drawStars(), showEvading: on => $('stars').classList.toggle('evading', on), caught: n => busted(n),
  get lyingLow() { return !!places.inside; }, get god() { return health.god; }, get raggar() { return youRaggar(); },
  // lab heist (#1722): the police see you only where you're lit, behind no wall, and drive to where they last saw you (#1124)
  // and hear what the noises raise: a sprint, your horn, a shot, a crash, a lamp shot out
  sight: policeClearLine ? { lightAt: (x, z) => lightAt(x, z, streetLamps), get dark() { return streetLamps.dark; }, clearLine: policeClearLine, noises, groundAt, get targetLift() { return policeLift(); } } : undefined,
  openLine: (ax, az, bx, bz) => buildings.clearOf(ax, az, bx, bz), inWater });

// ---------- onlookers: people stop and stare at a chase, your crash, a drift or a fast pass (src/game/onlookers.ts) ----------
const onlookers = new Onlookers({ get started() { return game.started; }, get stars() { return wanted.stars; }, get you() { return game.ride ?? player; }, police: wanted.onDuty, get yourCar() { return game.inCar ? game.pcar : null; }, stare: (o, r, s) => crowd.stare(o, r, s) });

// ---------- places: safehouses (lie low to lose your stars) and the trisslott kiosk ----------
// the getter is read when a place uses it, so it follows the stars
const places: Places = new Places({ footprints: bPolys, roads: R, police: wanted.onDuty, lieLow: secs => wanted.lieLow(secs), toast, get stars() { return wanted.stars; } });
const mapPlaces = onMaps(places.list, [BEACH_LABEL]);   // and Slättsjöbadet's name, on the minimap and the M map only (#2602)
placeBuildings({ scene, places, heightAt: hAt, boxGeo, paintMat });
const salonOpen = () => isOpenAt(SALON_HOURS, hourOf(dayClock));   // the salon keeps its hours: its lamps on, its door unlocked, its chair cutting
const salonDoor = new ShopDoor({ room: salonRoomBox, door: SALON_DOOR, leaf: SALON_DOOR_LEAF, get isOpen() { return salonOpen(); }, you: player, get riding() { return !!game.ride; } });   // swings open as you come to it, and is locked from outside out of hours (src/game/shop-door.ts)
buildings.addBarrier(salonDoor);
const salonMeshes = new SalonMeshes({ scene, hemi, room: salonRoomBox, player: player.mesh, nightLevel: () => dark, doorOpen: () => salonDoor.openShare, lightsOn: salonOpen });
const pizzeriaOpen = () => isOpenAt(PIZZERIA_HOURS, hourOf(dayClock));   // the pizzeria keeps its hours: its lamps on, its door unlocked
const pizzeriaDoor = new ShopDoor({ room: pizzeriaRoomBox, door: PIZZERIA_DOOR, leaf: PIZZERIA_DOOR_LEAF, get isOpen() { return pizzeriaOpen(); }, you: player, get riding() { return !!game.ride; } });   // swings as the salon's, and is locked from outside out of hours
buildings.addBarrier(pizzeriaDoor);
const pizzeriaMeshes = new PizzeriaMeshes({ scene, hemi, room: pizzeriaRoomBox, frontBase: pizzeriaFrontBase(heightfield), nightLevel: () => dark, doorOpen: () => pizzeriaDoor.openShare, lightsOn: pizzeriaOpen, doc: document });
const skrotenMeshes = new SkrotenMeshes({ scene, heightAt: hAt, owner: () => yardOwner.owner, now: () => loop.drawnS, layout: yard, coarse, carModel: d => vehicleVisuals.template(d), nightLevel: () => dark, calmMotion });
const priceTags = new PriceTags({ doc: document, cars, visibleModel: c => vehicleVisuals.visibleModel(c) });   // Plåt-Pelle's price in the windscreens and rear windows on his lot
await step(LoadPartId.FURNITURE);
// ---------- street furniture: lamps, benches and bins from OSM, rules where OSM says nothing (#144, src/world/furniture/) ----------
// after the trees, the streetscape and the places, which it keeps clear of
const DEBUG_FURNITURE = showsDebugView(DEBUG_PARAM, DebugView.FURNITURE);   // ?debug=furniture tints by source
const furniture = (function () {
  const t0 = performance.now(), exclusions = furnitureExclusions(places.list);
  const layout = placeFurniture({ data: D, roads, heightfield, buildings, water, trees: allTreeSpots, street: street.layout, exclusions, overrides: FURNITURE_OVERRIDES, outbuildingDoorsAt });
  const draw = new StreetFurniture(layout.placements, { groundAt, debugSources: DEBUG_FURNITURE, luminaire: lampGlass }); scene.add(...draw.meshes); if (draw.wires) scene.add(draw.wires);
  return { layout, draw, ms: performance.now() - t0 };
})();
const furnitureLoose = (id: string) => !!rapierLab?.isPlacementLoose(id);
let footSolids = new FootSolids(furniture.layout.placements, groundAt, furnitureLoose);   // what stops you on foot at street furniture: a bus shelter's glass, a stop sign's pole, a planter (src/world/furniture/foot-solids.ts); not the crowd, who walk their own path; asked before the walls, so the walls have the last word and no shelter pushes you into a house
let furnitureAtLoad = furniture.layout.placements; // the builder's preview starts from this (#779); a save makes the preview it
// ---------- plots: the ground each house owns, its driveway and the hedges, fences and walls round it, and the fences round industrial land, inferred (#401) ----------
// after the furniture: the hedges make room for the mailboxes
const DEBUG_PLOTS = showsDebugView(DEBUG_PARAM, DebugView.PLOTS);   // ?debug=plots outlines the plots and driveways
// the boundaries, the industrial fences and the driveways' paving cost a good part of the page's start: they are built
// after the first frame, behind the intro, or by Start when that comes first (#1362); test-hook readers wait for `ready`
const plots = { layout: street.plotLayout, runs: [] as BoundaryRun[], draw: { meshes: [] as THREE.Mesh[], triangles: 0, update: (_x: number, _z: number) => {} }, drives: { meshes: [] as THREE.Mesh[], triangles: 0 }, ready: false, ms: street.plotMs };   // laid out with the streetscape, which lowers the curb at their driveways
if (DEBUG_PLOTS) scene.add(new PlotOutlines(plots.layout, groundAt).mesh);
let builtFences: (fences: PlotBoundaries) => void = () => {}, failedFences: (err: unknown) => void = () => {};
// for the Rapier world, which knocks their panels off
const fencesBuilt = new Promise<PlotBoundaries>((resolve, reject) => { builtFences = resolve; failedFences = reject; });
fencesBuilt.catch(() => {});   // handled here, so a failure isn't an unhandled rejection; the build's own catch warns
// where a driveway's paving starts, along it (m): where its street's strips end (fullM), or sooner where they aren't
// drawn, as where a house stands at the street and the sidewalk stops short of its wall. The strips are looked for
// first, within CURB_SEARCH_M: on the outside of a bend the 0.15 m curb top can start a few centimetres out
const PAVED_STEP_M = 0.1, CURB_SEARCH_M = 0.5;
const pavedFromM = (p: readonly number[], fullM: number) => {
  const [ax, az, bx, bz] = p, length = Math.hypot(bx - ax, bz - az) || 1;   // its first piece, which leaves the street (or a track's path)
  let onStrips = false;
  for (let m = PAVED_STEP_M; m < Math.min(fullM, length); m += PAVED_STEP_M) {
    const on = streetIndex!.surfaceAt(ax + ((bx - ax) * m) / length, az + ((bz - az) * m) / length) !== null;
    if (on) onStrips = true;
    else if (onStrips || m >= CURB_SEARCH_M) return onStrips ? m : PAVED_STEP_M;
  }
  return fullM;
};
let plotsBuilt = false;
/** Builds the boundaries and the paving, the first time it is called. */
function buildPlots() { if (plotsBuilt) return; plotsBuilt = true; try {
  const t0 = performance.now(), layout = plots.layout;
  const mailboxes = furniture.layout.placements.filter(p => p.kind === 'mailbox' || p.kind === 'mailbox-stand');
  const industrial = industrialFences({ data: D, roads, buildings, keepOut: yard.outlines, driveways: [...layout.flatMap(p => (p.driveway ? [p.driveway] : [])), ...petrolStations.map(wayIn), ...rangeDriveways(D.r), ...landmarkWaysIn()], inWater });   // the range's way in from Åkarevägen crosses the estate's edge
  plots.runs = [...layoutBoundaries(layout, ri => street.sides[ri].profile, { mailboxes, buildings: buildings.footprints, roads: roads.lines.map((l, ri) => ({ p: l.p, c: l.c, use: D.r[ri].s, widthM: D.r[ri].w })), fences: industrial }), ...industrial];
  plots.runs.push(...FENCE_RUNS);   // the fence along Slättsjön's bathing place (#2602)
  plots.runs.push(...fieldBoundaries({ data: D, roads, buildings, plots: layout, runs: plots.runs, inWater, standing: [...furnitureExclusions(places.list), ...furniture.layout.placements.map(({ x, z, kind }) => ({ x, z, r: Math.max(FURNITURE[kind].widthM, FURNITURE[kind].depthM) / 2 }))] }));   // the stone walls and roundpole fences along the fields (#305)
  const fences = new PlotBoundaries(plots.runs, { groundAt, wallNearM: coarse ? WALL_NEAR_COARSE_M : WALL_NEAR_M }); scene.add(...fences.meshes); plots.draw = fences;
  plots.drives = new DrivewaySurfaces(layout, { groundAt, surfaceOf: p => drivewaySurface(p, street.sides[p.ri].profile),
    // a generated driveway starts at its street's carriageway edge, at right angles to it (driveway() in plots.ts), or
    // past a street's end at the nearest edge of the street as mapped; a track there may start on another road or path,
    // or join another plot's driveway, where no strips are found and it is laid from its start
    pavingStartM: p => pavedFromM(p.driveway!.p, streetsideBackM(sideSpecOf(street.sides[p.ri], p.side), R[p.ri].c) - ROAD_W[R[p.ri].c] / 2),
    crossesRoad: p => drivewayCrossesRoad(p.driveway!, ri => ri === p.ri || ri === p.driveway!.fromRi || (!!R[p.ri].n && R[ri].n === R[p.ri].n), roads) }); scene.add(...plots.drives.meshes);
  boundaryIndex = new BoundaryIndex(plots.runs);   // what cars drive into
  plots.ms += performance.now() - t0; plots.ready = true; builtFences(fences);
} catch (err) { console.warn('Plots: the boundaries and paving failed to build', err); failedFences(err); }
finally {   // the windows' light on the ground stops at the hedges, fences, walls and houses, so it waits for them (#1392); failed plots only leave it uncut there. A picket fence or a low wall lets some of it past (LIGHT_PAST)
  setTimeout(() => windowSpill.finish(scene, groundAt, (x, z, r) => (buildings.contains(x, z) ? 0 : lightPast(boundaryIndex?.touching(x, z, r) ?? 0)))); } }   // a task of its own: Start may be waiting for the plots
requestAnimationFrame(() => setTimeout(buildPlots));

// ---------- gardens: ornamental shrubs and flower beds on the houses' plots (#145) ----------
// placed by src/world/gardens.ts, drawn by src/world/mesh/garden-meshes.ts; built after the first frame, as the plots'
// boundaries are, or by Start before it. ?gardens=off leaves them out, for comparing
const GARDENS_REACH_M = 130, GARDENS_REACH_COARSE_M = 70;
const gardens = { layout: null as GardenLayout | null, draw: null as GardenMeshes | null, ms: 0 };
function buildGardens() {
  if (gardens.layout || new URLSearchParams(location.search).get('gardens') === GardensSetting.OFF) return;
  try {
    const t0 = performance.now(), shops = new Set([...shopfrontByBuilding.keys()].map(b => D.b[b].p));
    gardens.layout = placeGardens({ data: D, roads, heightfield, buildings, plots: plots.layout, profileOf: ri => street.sides[ri].profile, trees: [...allTreeSpots, ...vegetation.layout.placements.flatMap(p => (p.archetype ? [p.x, p.z, p.scale] : []))], wildShrubs: vegetation.layout.placements.filter(p => !p.archetype).map(p => ({ x: p.x, z: p.z, r: crownRadiusM(p) })), furniture: furniture.layout.placements, shops, exclusions: furnitureExclusions(places.list), inWater, street: streetIndex ?? undefined, outbuildingDoorsAt });
    gardens.draw = new GardenMeshes(gardens.layout, { groundAt, colour: t => col(VEGETATION_PALETTE[t]), reachM: coarse ? GARDENS_REACH_COARSE_M : GARDENS_REACH_M, tint: showsDebugView(DEBUG_PARAM, DebugView.VEGETATION) ? col(0xe03030) : undefined });
    scene.add(...gardens.draw.meshes);
    gardens.ms = performance.now() - t0;
  } catch (err) { console.warn('Gardens: failed to build', err); }
}
requestAnimationFrame(() => setTimeout(buildGardens));

// ---------- town trees and riverside greenery (#250): placed by src/world/vegetation.ts, drawn per chunk by src/world/mesh/vegetation-renderer.ts ----------
// after the furniture, which trunks keep clear of. ?veg=low|medium|high overrides the quality (touch screens get low until #72),
// ?lod=near|medium|far shows one level everywhere, ?debug=vegetation tints by context
const VEG_DEBUG_TINT = { [VegetationContext.TOWN_GREEN]: col(0xe0a020), [VegetationContext.RIVERSIDE]: col(0x2080e0), [VegetationContext.OPEN_GRASS]: col(0xd040c0) };
const vegetation = (function () {
  const t0 = performance.now(), params = new URLSearchParams(location.search);
  const layout = placeVegetation({ data: D, roads, buildings, heightfield, water, trees: allTreeSpots, furniture: furniture.layout.placements, street: streetIndex ?? undefined, track: raceTrack, planted: PLANTED, clear: keptClear });
  const asked = params.get('veg'), quality = Object.values(VegetationQuality).find(q => q === asked) ?? (coarse ? VegetationQuality.LOW : VegetationQuality.HIGH);
  const lod = detailLevelNamed(params.get('lod'));
  const debug = showsDebugView(DEBUG_PARAM, DebugView.VEGETATION);
  const draw = new VegetationRenderer(layout.placements, { groundAt, colour: t => col(VEGETATION_PALETTE[t]), quality, forceLevel: lod, tint: debug ? p => VEG_DEBUG_TINT[p.context] : undefined });
  scene.add(...draw.meshes);
  // a soft tint of the canopy on the ground, lighter than the forest's shadows: it shades, it doesn't stand in for the moving sun's
  const contact: number[] = [];
  for (const p of draw.kept) contact.push(p.x, p.z, 1.2 * crownRadiusM(p));   // only under what is drawn: low quality thins
  ground.bakeTreeShadows(contact, blobTex(), 0.25, 1);
  return { layout, draw, quality, ms: performance.now() - t0 };
})();
// the lamps light up in the dark, with the cars' lamps (src/game/street-lamps.ts, src/game/render/street-lights.ts, #144 §9)
const lampSpots = [...lampEmitters(furniture.layout.placements), ...petrolStations.map(stationLamp), ...landmarkLamps()], streetLamps = new StreetLamps(lampSpots);
const streetLights = new StreetLights({ scene, doc: document, emitters: lampSpots, groundAt, luminaire: lampGlass, lamps: streetLamps });
landLamps();   // a visit that starts in the dark starts with the lamps warm, not just struck and deep red
// the kiosk's and the cats' menus (src/game/kiosk-cat-menus.ts); trisslott is declared further down
const kioskSide = () => kioskSideAt(hourOf(dayClock));   // the kiosk keeps its hours with its keeper (#1521)
const kioskBack = new KioskBackHatch({ get side() { return kioskSide(); }, player, get onFoot() { return !game.ride; } });   // her night side, round the back (#1521)
const kioskShutter = new KioskShutter();   // its front shutter, rolled down at closing (#1521)
const kioskFront = () => kioskShutter.frontSide(kioskSide());   // what its front hatch serves: shut until the shutter is all the way up
const kioskVisits = new KioskVisits();   // she remembers your visits for the session (src/game/kiosk-visits.ts)
const kioskCatMenus = new KioskCatMenus({ game, items, player, colony, health, openMenu, esc, toast, scratch: () => trisslott.scratch(), potato: () => { if (hotPotato.holding && hotPotato.aimedAt < 0) openPassMenu(); else hotPotato.start(); }, wallet, nearPlace, get kioskSide() { return kioskFront(); }, visits: kioskVisits, get stars() { return wanted.stars; }, showHeart, drawPets, drawTreats: () => inventoryChanged(CAT_TREAT.id), drawHealth });
const { openKiosk, petCat, openOwnCat } = kioskCatMenus;
// Skroten, which buys the car you drive in (src/game/skroten.ts); actions is declared further down
const RING_STOPPED_MS = 1; // a car slower than this on the ring has stopped there, and calls Plåt-Pelle over (m/s)
const atSkroten = () => !!(game.inCar && game.pcar && places.skrotenAt(game.pcar.x, game.pcar.z));
const skrotenOpen = () => isOpenAt(SKROTEN_HOURS, hourOf(dayClock));   // its hours, on the game's clock
// the car just sold, for the engine and the door to switch off and shut on the next frame: selling forgets it as the last car
let soldFrom: Car | null = null;
// the car the village parked in place of each one sold, for the multiplayer lab to give the others too
const replacedBy = new WeakMap<Car, Car>();
// Plåt-Pelle where you can meet him: nowhere while he's in his hut, whose door spot the rules keep him at
const pelleOut = () => yardOwner.owner.mode === OwnerMode.INSIDE ? null : yardOwner.owner;
const skroten: Skroten = new Skroten({ game, player, get owner() { return pelleOut(); }, get stars() { return wanted.stars; }, get isOpen() { return skrotenOpen(); }, openMenu, toast, atSkroten, liftAt: yard.workshop?.bay ?? null,
  modelId: c => vehicleVisuals.definition(meshed(c))?.id, carName, wallet,
  sellCar: c => { colony.hopOffCar(meshed(c)); actions.getOut(); soldFrom = game.lastCar; game.lastCar = null; removeCar(c); const nc = fleet.replaceSold(c, player); if (nc && lab.on('multiplayer')) replacedBy.set(c, nc); },
  openGarage: c => { if (garage.open(c)) flakeWarmer.warm(c.type, meshed(c).mesh); } });   // warmed on opening, so the first special paint tried on doesn't stall
// its gate, shut outside its hours (src/game/skroten-gate.ts)
const skrotenGate = new SkrotenGate({ get isOpen() { return skrotenOpen(); }, you: player, cars, inYard: (x, z) => inYard(yard, x, z) });
buildings.addBarrier(skrotenGate);
// stay in the yard past closing time and he tells you to leave (src/game/closing-time.ts)
const canSpeak = () => !hud.toasting && game.titleCardShowT <= 0 && !!kmenu.hidden;   // nothing else is being said: Skroten's lines wait their turn
const closingTime: ClosingTime = new ClosingTime({ get isOpen() { return skrotenOpen(); }, inYard: () => inYard(yard, player.x, player.z), get canSpeak() { return canSpeak(); }, toast });
// Bulten, Plåt-Pelle's yard dog (src/game/yard-dog.ts): barks at you, chases you out with stars or after closing, and E pets him
const bulten: { x: number; z: number }[] = [];   // Bulten, once he is made below, for Plåt-Pelle to stop short of
const yardOwner: YardOwner = new YardOwner({ inYard: (x, z) => inYard(yard, x, z), collide, rnd: makeRnd(449), heaps: yard.heaps, get you() { return game.ride ?? player; }, get riding() { return !!game.ride; }, get stars() { return wanted.stars; }, get isOpen() { return skrotenOpen(); }, get carOnRing() { return atSkroten() && Math.abs(game.pcar!.v) < RING_STOPPED_MS; }, get canSpeak() { return canSpeak(); }, crowd: crowd.npcs, cars, walkers: [{ list: crowd.npcs, r: PEDESTRIAN_WALL_R_M }, { list: colony.cats, r: CAT_R_M }, { list: bulten, r: DOG_R_M }], chat: () => skroten.talk() });   // Plåt-Pelle working his yard (#449), and his hut
buildings.addBarrier(yardOwner);   // and his body, which you and the cars stop at as at a wall, and which moves with him (#2041)
const yardDog: YardDog = new YardDog({ inYard: (x, z) => inYard(yard, x, z), collide, rnd: makeRnd(687), get you() { return game.ride ?? player; }, owner: yardOwner.owner, get riding() { return !!game.ride; }, get stars() { return wanted.stars; }, get sentAfterYou() { return closingTime.sendsDog; }, cars, get canSpeak() { return canSpeak(); }, get cat() { const k = colony.owned; return k && !colony.home && !k.ride && !game.ride ? k : null; }, metCat: good => colony.metDog(good), scareCat: from => colony.scare(from), playCat: (from, chasing) => colony.playDog(from, chasing), toast, shove: shovePlayer });
bulten.push(yardDog.dog);
const yardDogMesh = new YardDogMesh({ scene, groundAt, geoCache, boxGeo, paintMat, blob, dog: yardDog.dog, now: () => loop.drawnS });
await step(LoadPartId.FINISHING);
// ---------- moose: stream in near the lake and along the roads, graze and bolt from a car that hits them (src/game/moose.ts, render/moose-mesh.ts) ----------
// the village around (x, z), where no moose spawns: three or more buildings in the building grid's cell there and the
// eight beside it, 40–80 m, so a lone sauna or barn by a field doesn't clear the moose from it. A building is filed in
// every cell it touches, so each is counted once, by its index
const HOUSES_FOR_VILLAGE = 3, _housesNear = new Set<number>();
const houseNear = (x: number, z: number) => { const cx = Math.floor(x / BUILDING_CELL_M), cz = Math.floor(z / BUILDING_CELL_M); _housesNear.clear();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of buildings.cellAt(cx + i, cz + j) ?? []) _housesNear.add(b); return _housesNear.size >= HOUSES_FOR_VILLAGE; };
const moose = new MooseHerd({ inWater, nearestRoad: (x, z, out) => roads.nearestRoad(x, z, out), collide, nearHouse: houseNear, nearYard, bounds: BOUNDS, coarse, cars,
  hit: (m, car) => { const c = car as Car, impact = Math.abs(c.v) * (1 - MOOSE_HIT_KEEP), cracks = crackLevel(c.dmg); crashes.crash(c, null, impact); impactSound.crash(c, null, impact, m, crackLevel(c.dmg) > cracks); c.v *= MOOSE_HIT_KEEP; } });   // a moose hit is a crash by the speed it takes off the car, as a snapped tree's, heard where it stood, then a hard slowdown
const mooseMesh = new MooseMesh({ scene, groundAt, geoCache, boxGeo, paintMat, blob, herd: moose });
// ---------- garage (#3): the lift's jobs on one screen, the car on a turntable in its own showroom (src/game/garage.ts, garage-hud.ts, render/showroom.ts) ----------
const garage = new Garage({ skroten, game, wallet, carName, recentColours: new RecentColours(() => localStorage), calmMotion: () => calmMotion.matches });
const garageHud = garageScreen({ root: $('garage'), canvas, body: document.body, garage, wallet, carName: () => (garage.car ? carName(garage.car) : ''),
  panels,
  getOut: () => { const o = commands.execute('exit', 'input'); if (!o.ok) toast(o.text, 2); } });   // the exit command, as E is: its refusals and hooks apply
const showroom = new Showroom({ scene, groundAt, sun, hemi });   // lit by its own lamps at any hour (#1878): its lit() wraps the frame's draw, in the loop's drawWithoutOwn
const inGarage = () => garage.isOpen;   // the car stands still, the cursor is free, and dragging turns the car
// every frame, after the car is driven (held still): the turntable turns its model, and the showroom stands round it
function placeGarage() { const c = garage.car; if (c) placeCar(meshed(c), garage.turn); showroom.update(c ? meshed(c).mesh : null, c ? c.h + garage.turn : 0, c ? c.h : 0); }
function nearPlace() { return game.ride ? null : places.nearest(player.x, player.z); }
function enterHouse(p: Place) { if (places.enter(p, player)) player.mesh.visible = false; }
function leaveHouse() { if (!places.leave()) return; player.mesh.visible = true; $('hide').hidden = true; }
// ---------- car damage: cracked glass, and smoke from the bonnet (src/game/render/car-damage.ts) ----------
const carDamage = new CarDamageFx({ scene, groundAt, profiles: PROFILES, tractorCab: TRACTOR_CAB, vehicleVisuals, rnd: dmgRnd, cars, puffs, showsMended: c => garage.showsMended(c) }), updateSmoke = carDamage.updateSmoke.bind(carDamage);

// ---------- låt det regna: L throws money in the air (src/game/cash-rain.ts) as banknotes that flutter down (src/game/render/banknotes.ts) ----------
const cashRnd = makeRnd(1000);                               // own stream for the banknotes and the confetti, so they don't shift the world's rolls
const banknotes = new Banknotes({ scene, camera, glint: () => daylight.glint, doc: document, groundAt, rnd: cashRnd, calmMotion });
const cashRain = new CashRain({ game, player, wallet, toast, pickLine, dropNotes: around => banknotes.drop(around), stare: (around, m, secs) => crowd.stare(around, m, secs),
  sayLater: line => loop.sayLater(line), get lyingLow() { return !!places.inside; }, get menuOpen() { return !kmenu.hidden; }, get calmMotion() { return calmMotion.matches; } });

// trisslott (src/game/trisslott.ts): the vinstplan is in economy.ts; a win fires confetti (src/game/confetti.ts), and a big one rains banknotes too
const confetti = new Confetti($('confetti') as HTMLCanvasElement, cashRnd, calmMotion);
// the tickets' own stream, so scratching doesn't shift the world's rolls; ?seed=n pins it
const trissRnd = makeRnd(trisslottSeed(new URLSearchParams(location.search), () => crypto.getRandomValues(new Uint32Array(1))[0]));
const trisslott = new Trisslott({ random: trissRnd, pick, now: () => game.clockS, toast, wallet,
  celebrate: kr => confetti.celebrate(kr), rainNotes: () => cashRain.showerWin(),
  draw: (bought, won, wonKr) => { playCounts.trisslott = { bought, won, wonKr }; } });
// het potatis (src/game/hot-potato.ts): bought at the kiosk; the others are names in toasts for now, and you pass the bomb from a menu
const potatoRnd = makeRnd(1972); // own stream, so the rounds don't shift the world's rolls
// the round is played at the kiosk: walking or driving off loses it, and the kiosk's item reopens a closed pass menu
const hotPotato = new HotPotato({ random: potatoRnd, toast, wallet, celebrate: kr => confetti.celebrate(kr), holdsIt: () => { const k = menuPlate.menuKind; if (k && k !== 'kiosk' && k !== 'potato') toast('Potatisen ä din! Välj vem i kiosken.', 2.5); else openPassMenu(); },
  atKiosk: () => nearPlace()?.kind === 'kiosk', toKiosk: () => (!game.inCar || commands.execute('exit', 'script').ok) && commands.execute('go kiosk', 'script').ok, draw: () => hud.drawPotato(POTATO_NAMES, hotPotato.holder, hotPotato.aimedAt, hotPotato.aliveByPlayer, hotPotato.playing) });
// the village players walk up and stand round the kiosk while a round runs, and the potato flies between hands (#1435)
const potatoPlayers = new PotatoPlayers({ scene, groundAt, personParts: (shirt, pants, hair) => personParts(shirt, pants, hair), ring: { ...kioskPoint(KIOSK.counterOutM), turnRad: KIOSK.turnRad }, you: player.mesh });
function openPassMenu() {
  openMenu('potato', '”Vem ska ha dä?”', hotPotato.targets().map((i): [string, string] => [String(i), POTATO_NAMES[i]]),
    k => hotPotato.pass(Number(k)), () => hotPotato.holding && hotPotato.aimedAt < 0);
}
// ?at=x,z[,yaw[,pitch]] starts the player there, looking that way: for review screenshots, such as the streetscape's (#187); on a building, on its roof (#1526)
(function () { const at = (new URLSearchParams(location.search).get('at') || '').split(',').map(Number);
  if (at.length < 2 || !at.every(Number.isFinite)) return; player.x = at[0]; player.z = at[1]; const roof = roomAt(rooms, player.x, player.z) ? 0 : roofsOnFoot.aboveGround(player.x, player.z); if (roof > 0) player.y = player.floor = roof; if (at.length > 2) view.camYaw = START_CAM[0] = at[2]; if (at.length > 3) START_CAM[1] = clamp(at[3], CAM_PITCH_MIN_RAD, CAM_PITCH_MAX_RAD); })();   // in a room (the salon), on its floor, not on the roof over it: a reload from the closet puts you back in front of it

// ---------- dev console: § in dev mode; each module registers its own commands (src/game/devconsole.ts) ----------
// before the input, whose pointerdown listener has to come after the console's
const commands = new Commands();
const devcon = new DevConsole({ root: $('devcon'), commands, canvas, get input() { return input; }, get enabled() { return DEV; }, panels });
registerWalletCommands(commands, wallet);
hotPotato.registerCommands(commands);   // potato: starts a round at the kiosk, for the hot-potato macro (src/game/hot-potato.ts)
pets.registerCommands(commands);
registerDogFriendsCommand(commands, colony);   // dog-friends [on|off]: your cat and Bulten (yard-dog.ts)
wanted.registerCommands(commands);
registerHealthCommands(commands, health, drawHealth);
registerStaminaCommands(commands, stamina);
registerInventoryCommands(commands, items, game, inventoryChanged);   // hold, stow, give (#713)
// first person on foot (#923, src/game/render/first-person.ts): zooming in past the closest camera looks from your own eyes; first-person [on|off] in the console
const firstPerson = new FirstPerson({ camera, game, view, player, shadowCamera: sun.shadow.camera, get bodyY() { return loop.playerGroundY + cameraRig.lift; }, get feet() { return loop.drawnFeet; }, jolt: cameraRig.jolt, get inside() { return !!places.inside; }, get showroom() { return inGarage(); }, get posing() { return lookBuilder.isOpen || !!colony.wand || !!salon?.seated; }, get steeringToy() { return !!rc?.steering || !!rc?.framing; }, waterLevelAt });   // and while you play with your cat, the camera steps back to show you, the wand and the cat
firstPerson.registerCommands(commands);
registerCarDamageCommand(commands, () => (game.inCar ? game.pcar : null));
registerFlatTyreCommand(commands, () => (game.inCar ? game.pcar : null));   // flat <wheel|off>: what the fotanglar do to a tyre
// tune panel (#277, #358): a slider per tunable, dev mode only; `tune panel` shows it, and the game keeps running behind it
const tuneRoot = document.createElement('div');
tuneRoot.hidden = true;
document.body.append(tuneRoot);
let tunePanelMounted = false;
const TUNE_CLOSE_KEY = 'Escape';   // the key code that closes it, as the console closes on
// a window in the panels store: the mouse is free while it's open, a screen (pause, garage) closes it, and so does Esc.
// The car still drives behind it (WASD, Space, E), but a module's own keys and M for the map wait, as they need the mouse free of windows
const closeTunePanel = () => { if (tuneRoot.hidden) return; tuneRoot.hidden = true; canvas.focus(); panels.close(PanelId.TUNE); };   // focus back to the game, as the console gives it
const tunePanelKey = (e: KeyboardEvent) => { if (tuneRoot.hidden || e.code !== TUNE_CLOSE_KEY || e.repeat) return false; e.preventDefault(); closeTunePanel(); return true; };
if (DEV) panels.register({ id: PanelId.TUNE, kind: PanelKind.WINDOW, needsCursor: true, takeKey: tunePanelKey, close: closeTunePanel });
registerTunableCommands(commands, tunables, DEV ? () => {
  if (!tunePanelMounted) { mount(TunePanel, { target: tuneRoot, props: { tunables, close: closeTunePanel, takeKey: tunePanelKey } }); tunePanelMounted = true; }
  tuneRoot.hidden = false;
  panels.open(PanelId.TUNE);
  return 'Tuning panel open: changes apply at once, and tune panel opens it again.';
} : undefined);
// the builder (#779): keys come from the unedited data, so the printed edits match the list in world/edits.ts
// the dev server (tools/game-vite.ts) writes both lists in one request; the page is not reloaded. A build without it, such as a preview, answers 404
// resolves once the file is written; rejects with the reason when the dev server refuses or can't be reached
const saveBuildingEdits = async (edits: BuildingEdit[], furnitureEdits: FurnitureOverride[] = []) => {
  const r = await fetch('/__builder/edit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ buildings: edits, furniture: furnitureEdits }) });
  if (!r.ok) throw new Error(await r.text());
  console.info(`Builder: saved ${edits.length} house and ${furnitureEdits.length} furniture edit(s)`);
};
// the builder's preview of the houses (#779): the edits saved in the file, those saved this session and the unsaved ones,
// applied to the unedited data, drawn, collided with and picked from as one list. A save adds to appliedEdits, so the next
// preview is the same picture
const appliedEdits: BuildingEdit[] = [...BUILDING_EDITS];
let shownHouses = applyBuildingEdits(unedited.b, appliedEdits);   // the houses as drawn, by the HouseMeshes' index
// each house's footprint in the collision index, by its key: the same index for the houses at load (D.b); a house
// added later gets its own, kept here for when it moves or is discarded
const footprintByKey = new Map(shownHouses.keys.map((k, i) => [k, i]));
const samePoints = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => v === b[i]);
// Rapier's walls, which the player's car drives into, are one mesh of every house: buildingsChanged marks it stale, and
// the next step builds it again from the houses as shown, when the world runs again after build mode, or once Rapier has
// loaded if the edits came first. Skroten's passable halls, by key, stay passable until they move, as in `buildings`
const passableKeys = new Set(yard.passable.map(i => shownHouses.keys[i]));
let rapierWallsStale = false;
const rapierPassable = () => shownHouses.keys.flatMap((k, i) => (passableKeys.has(k) ? [i] : []));
function buildingsChanged(pending: readonly BuildingEdit[]) {
  const was = new Map(shownHouses.keys.map((k, i) => [k, shownHouses.buildings[i]]));
  shownHouses = applyBuildingEdits(unedited.b, [...appliedEdits, ...pending]);
  const fronts = planShopfrontsOf(shownHouses.buildings);   // before the houses' redraw, which reads them: a moved shop's front moves with it
  const changed = houses.update(shownHouses.buildings, shownHouses.keys);
  shopfrontMeshes?.dispose(); shopfrontMeshes = addShopfronts(scene, fronts, hAt);
  // planSigns measures every house's door, so only when a building with a sign moved: its sign follows its wall. Each draw has its own atlas, so freeing the old one frees nothing the new one uses
  if (changed.some(i => signedBuildings.has(i))) { signMeshes?.dispose(); signMeshes = addSigns(scene, signsOn({ ...D, b: shownHouses.buildings }), maxAnisotropy); }
  shownHouses.keys.forEach((k, i) => { const b = shownHouses.buildings[i], old = was.get(k), moved = !old || !samePoints(old.p, b.p); let at = footprintByKey.get(k); was.delete(k);
    if (!moved && old!.h === b.h) return;   // a house left where it was keeps its footprint, so Skroten's passable halls stay passable
    rapierWallsStale = true; if (moved) passableKeys.delete(k);
    if (at === undefined) footprintByKey.set(k, at = buildings.addFootprint(b.p)); else if (moved) buildings.replaceFootprint(at, b.p);
    roofs.setRoof(at, b); });   // the roof you stand on follows the house you see (#1526)
  for (const k of was.keys()) { buildings.stopColliding(footprintByKey.get(k)!); rapierWallsStale = true; }   // a discarded add: no house has its key now
}
// the build mode (#779): `build` opens it; the panel is in the game's page
// the build mode is a screen (the world stops, the cursor is free, the console closes); its keys come through the panels to buildMode.takeKey
panels.register({ id: PanelId.BUILD, kind: PanelKind.SCREEN, needsCursor: true, takeKey: e => buildMode.takeKey(e), close: () => buildMode.toggle(false) });
const buildMode = new BuildMode({
  pickable: () => shownHouses, buildingsChanged, scene, camera, canvas, panel: $('build-panel'),
  furniture: () => furniture.layout.placements,
  // the builder's preview (#779): the furniture as it was at load or last saved, with the unsaved edits applied, redrawn in place
  furnitureChanged: pending => {
    const placements = previewFurniture(furnitureAtLoad, pending);
    const draw = new StreetFurniture(placements, { groundAt, debugSources: DEBUG_FURNITURE, luminaire: lampGlass });
    for (const mesh of furniture.draw.meshes) scene.remove(mesh);
    furniture.draw.wires?.removeFromParent();
    furniture.draw.dispose(); // frees its meshes, geometry and body material; the lamp glass is shared, so it stays
    scene.add(...draw.meshes); if (draw.wires) scene.add(draw.wires);
    furniture.draw = draw;
    furniture.layout = { ...furniture.layout, placements };
    glass.setPanes(panesOf(placements, groundAt)); const drawnBroken = new Set<string>(); for (const p of glass.panes) if (breakables.isBroken(p.id)) { draw.setPaneBroken(p.placementId, p.k, true); drawnBroken.add(p.id); } glassShards.keepOnly(glass.panes, id => drawnBroken.has(id));   // the glass where the shelters now stand, and what is broken still broken in the new drawing, its shards still down; a pane drawn whole, gone or moved takes its shards with it
    footSolids = new FootSolids(placements, groundAt, furnitureLoose);
  },
  focus: () => { const c = game.ride ?? player; return { x: c.x, y: groundAt(c.x, c.z) + 1, z: c.z }; },
  // the game already shows what's saved: it becomes the base the next previews start from, so nothing flashes back
  // only the dev server can write the edit files; a built page, a player's in a mode among them, copies or downloads them instead
  save: import.meta.env.DEV ? async (edits, furnitureEdits) => { await saveBuildingEdits(edits, furnitureEdits); appliedEdits.push(...edits); furnitureAtLoad = furniture.layout.placements; } : undefined,
  groundAt, setPaused: on => { game.paused = on; }, redraw: () => loop.redraw(),
  openScreen: () => panels.open(PanelId.BUILD),
  closeScreen: () => panels.close(PanelId.BUILD),
});
registerBuilderCommands(commands, {
  base: unedited,
  caller: () => (game.ride ?? player),
  // the console's save shows at once too: the edit joins the applied list, and the preview is redrawn from it. Only the
  // dev server can write the file, as for build mode's Save
  save: import.meta.env.DEV ? async edits => {
    try {
      await saveBuildingEdits(edits);
    } catch (err) {
      console.warn('Builder: save failed', err);
      throw err;
    }
    appliedEdits.push(...edits);
    buildingsChanged(buildMode.pending);
  } : undefined,
  toggleMode: on => buildMode.toggle(on),
});
registerEmoteCommand(commands, player, whyCantEmote);   // emote dance, emote kiss, …
registerSettingsCommands(commands, settings, shownSettings(id => lab.on(id)), () => keepTimeSettings());   // settings outlines off, settings reset: as the pause menu does, saved; the hour caught up with the clock first, which the game writes only while paused
// lab on <id> writes ?lab= and loads the page again, with ?at= so you start where you stand (or where the car you drive does)
registerLabCommands(commands, { lab, search: () => location.search, reload: search => { location.search = search; }, at: () => atParam(spotNow()) });
registerUrlCommand(commands, { search: () => location.search, reload: search => { location.search = search; }, at: () => atParam(spotNow()), vehicleIds: stallVehicles.map(v => v.id) });   // url clouds=clear time=18
// go ringbanan (#2068): RINGBANAN_BESIDE_M off the RC plane, square to the row its stand stands in (the car on one
// side of the plane, the helicopter on the other) and on the side away from the ring course's first ring, facing that
// ring, so E takes the plane, not the toy beside it, and throws it that way; Torget until the lab's code has loaded
const RINGBANAN_BESIDE_M = 1.2;   // within reach of the plane, and farther from the car and the helicopter, 1.6 m along the row
function ringbananSpot() { const p = rc?.plane, r0 = rings?.course.rings[0]; if (!p || !r0) return { ...HOME, name: 'Torget' };
  const dx = r0.x - p.x, dz = r0.z - p.z, h = Math.atan2(dx, -dz), side = Math.sin(p.h) * dx - Math.cos(p.h) * dz > 0 ? -1 : 1;   // the plane's nose is square to the row
  return { x: p.x + Math.sin(p.h) * side * RINGBANAN_BESIDE_M, z: p.z - Math.cos(p.h) * side * RINGBANAN_BESIDE_M, h, name: "the RC plane's stand, facing the ring course" }; }
// lab donuts: the loan ends once you walk away from the car, so it isn't a free car
function returnDonutLoan() { let i = 0; while (i < cars.length && !cars[i].lent) i++; const c = cars[i]; if (!c || !loanOver(!!game.ride, player.x - c.x, player.z - c.z)) return; if (game.lastCar === c) game.lastCar = null; colony.hopOffCar(meshed(c)); removeCar(c); toast('”Tack för lånet. Den tar ja tebax.”', 3); }
// the car you last got out of, else a raggarbil from the `car` command, set on the car park's start
function bringDonutCar() { let c = game.lastCar && cars.find(o => o === game.lastCar && !wrecked(o) && o.T.locomotion !== Locomotion.WATER && topSpeedOf(o) * o.T.off > DRIVING.DRIFT_MIN_V);   // a stock EPA can't drift out there, nor a hull at all
  if (!c) { if (commands.execute('car impala1970', 'input').ok) c = cars.at(-1); if (c) c.lent = true; }
  if (!c) return;
  Object.assign(c, DONUT_START); c.v = c.slip = c.drift = c.boost = 0; c.air = c.vy = c.airT = 0; c.vh = c.h; placeCar(meshed(c)); }
// where you stand (or the car you drive does) and where the camera looks: ?at= for lab on, and for the coordinates line further down
function spotNow(): Viewpoint { const o = game.ride ?? player; return { x: o.x, z: o.z, yaw: view.camYaw, pitch: view.camPitch }; }
// go <place>: you, or the car you drive, straight there, out of any safehouse first, and off a bass box you man (lab crews), whose seat would put you back on it
places.registerCommands(commands, (x, z, name, h, car) => { leaveHouse(); if (crews?.onBox) crews.climbDown(); rider.cancel(); actions.stepOffRide(); const c = game.inCar ? game.pcar : null;
  if (c) { if (car) ({ x, z, h } = car); c.x = x; c.z = z; if (h !== undefined) c.h = h; c.v = c.slip = c.drift = c.boost = 0; c.air = c.vy = c.airT = 0; c.vh = c.h; placeCar(meshed(c)); } else { standAt(player, x, z); player.speed = 0; if (h !== undefined) player.h = view.camYaw = h; } return 'You are at ' + name + '.'; },   // on the ground there, not as high as the roof you left (#1526); on foot facing the spot's way, the camera behind you
  { ...(yard.workshop ? { verkstan: { x: yard.workshop.bay.x, z: yard.workshop.bay.z, name: "Plåt-Pelle's lift", h: Math.atan2(yard.workshop.bay.inX, -yard.workshop.bay.inZ) } } : {}),   // go verkstan: onto the lift, nose in from the door, so the body fits between the posts
    shovel: { ...inFrontOf(SHOVEL_PICKUP), name: 'the shovel by Torget' }, table: { ...inFrontOf(WEAPON_TABLE[Math.floor(WEAPON_TABLE.length / 2)]), name: "the range's weapon table" }, bench: { ...rangeAt(GUN_BENCH.acrossM, GUN_BENCH.downM + 0.7), h: RANGE_HEADING + Math.PI, name: "the range's gun bench" }, ...Object.fromEntries(petrolStations.map((s, i) => [i ? `macken-${i + 1}` : 'macken', { ...stationSpot(s), name: s.name }])),   // go macken, macken-2: beside the pumps
    ...(hagaStart ? { hagabanan: { ...hagaStart, name: "Hagabanan's start gate" } } : {}),   // go hagabanan: just past the gate, facing down the start straight
    ...(lab.on('donuts') ? { donuts: () => { if (game.inCar) return { ...DONUT_START, name: 'the car park by the raggare' }; bringDonutCar(); return { x: DONUT_START.x - Math.cos(DONUT_START.h) * DOOR_STAND_M, z: DONUT_START.z - Math.sin(DONUT_START.h) * DOOR_STAND_M, h: DONUT_START.h, name: 'your car on the car park' }; } } : {}),   // go donuts (lab donuts): your last car brought out, you at its door
    vattenskoter: () => game.ride ? refuse(GO_REFUSAL.IN_CAR, actions.offFirst) : (mooredJetski(), { x: JETSKI_MOORING.x, z: JETSKI_MOORING.z + JETSKI_SHORE_M, h: JETSKI_MOORING.h, name: "the camping's jetski" }),   // go vattenskoter (#2786): the hire jetski back at its mooring, and you on the bank behind it, in reach
    ...(BUS_BAY ? { busstation: { x: BUS_BAY.x + Math.cos(BUS_BAY.h) * GO_BUS_SIDE_M + Math.sin(BUS_BAY.h) * GO_BUS_AHEAD_M, z: BUS_BAY.z + Math.sin(BUS_BAY.h) * GO_BUS_SIDE_M - Math.cos(BUS_BAY.h) * GO_BUS_AHEAD_M, h: BUS_BAY.h + Math.PI, name: 'Vrigstad busstation' } } : {}),   // go busstation: on the shelter's side of the bus, 5 m ahead of its front door and facing it, so the camera behind you clears the shelter
    bakgarden: { ...WITNESS_YARD, name: 'the yard behind Torget' },   // go bakgarden: the witness mode's spot, out of every street's sight
    hemkop: { ...PANT_STAND_AT, name: "the pantmaskin at Hemköp" },   // go hemkop: in front of the pantmaskin by its door
    frisor: salonGoTarget(game, () => actions.offFirst),   // go frisor: inside, behind the chair, facing it and the mirror (#2924); refused in a car, which couldn't get out of the room
    pizzeria: pizzeriaGoTarget(game, () => actions.offFirst), 'janne-vegas': pizzeriaGoTarget(game, () => actions.offFirst, PizzeriaSpot.SLOTS),   // go pizzeria: inside Nya Gondola's door, looking at its machines (#133); refused in a car
    tallasen: { x: A_PLAN.x, z: A_PLAN.z, h: A_PLAN.angle, name: 'the centre spot at Tallåsen' },   // go tallasen: on the A-plan, facing the north goal (#2530)
    slattsjon: { x: -164.1, z: -675.6, h: 0.48, name: "Slättsjön's south shore" },   // go slattsjon: on the grass facing the lake, where its bed slopes gently down to deep enough to swim 6 m out (#92)
    pastorn: () => { const p = pastornTalk.pose, a = p.h + GO_PASTORN_SIDE_RAD; return { x: p.x + Math.sin(a) * GO_PASTORN_M, z: p.z - Math.cos(a) * GO_PASTORN_M, h: a + Math.PI - GO_PASTORN_SIDE_RAD / 2, name: 'Pastorn, by the church tower' }; },   // go pastorn: in reach in front of her wherever she strolls, a little to her side so you don't hide her from the camera, facing her
    vaxjovagen: { x: -42, z: 350, h: Math.atan2(-16, -36), name: 'Växjövägen, heading out of the village' },   // go vaxjovagen: south of the houses, facing down the road out, where three stars set a roadblock ahead (#2764)
    traffic: () => { if (game.ride) return refuse(GO_REFUSAL.IN_CAR, actions.offFirst); const at = fleet.stopNearestTraffic(player);   // go traffic: on foot at a traffic car's driver's door, where it waits for you to take it (#1763)
      return at ? { ...at, name: "a traffic car's door" } : refuse(GO_REFUSAL.NO_TRAFFIC, 'No traffic to go to.'); },
    person: () => { if (game.ride) return refuse(GO_REFUSAL.IN_CAR, actions.offFirst); const n = crowd.nearestToVisit(player.x, player.z); if (!n) return refuse(GO_REFUSAL.NO_PERSON, 'Nobody about to talk to.');   // go person: a step from the nearest person who'd talk, facing them, so E talks (#718)
      const d = Math.hypot(player.x - n.x, player.z - n.z) || 1, ux = (player.x - n.x) / d, uz = (player.z - n.z) / d; return { x: n.x + ux * VISIT_STAND_M, z: n.z + uz * VISIT_STAND_M, h: Math.atan2(-ux, uz), name: 'someone in the street' }; },
    range: { ...GALLERY_SPOT, name: "the shooting range's firing line" },   // go range: where E starts a round (#545)
    slattsjobadet: { ...BEACH_SPOT, name: BEACH_LABEL.t },   // go slattsjobadet: on the sand by the water at Slättsjön's bathing place, facing the lake (#2602)
    hopptornet: { x: tower.ladders[0].landings[0].x, z: tower.ladders[0].landings[0].z, h: Math.atan2(tower.ladders[0].fx, -tower.ladders[0].fz), car: BEACH_SPOT, name: "the diving tower's ladder" },   // go hopptornet: on the jetty's head at the diving tower's ladder, facing it; a car to the sand, as the jetty is too narrow for one (#2603)
    ringbanan: () => game.ride ? refuse(GO_REFUSAL.IN_CAR, actions.offFirst) : rc ? (rc.readyAtStand(), rcPlay?.ready(ToyKind.PLANE), ringbananSpot()) : refuse(GO_REFUSAL.NO_RC, 'The RC toys are not out yet.'),   // go ringbanan: beside the RC plane at its stand, the remote put down and the plane brought back first as go rc does, facing the ring course's first ring, so E throws it that way (#2068)
    rc: () => game.ride ? refuse(GO_REFUSAL.IN_CAR, actions.offFirst) : rc ? (rcPlay?.forget(), rc.readyAtStand()) : refuse(GO_REFUSAL.NO_RC, 'The RC toys are not out yet.'),   // go rc: behind the plane at your stand, the plane brought back to it if it is away; a challenge go ringbanan set up is forgotten
    ...(lab.on('heist') ? { heist: { x: BANK_HEIST.start.x, z: BANK_HEIST.start.z, h: START_HEADING, name: 'the start of the night heist' } } : {}),   // go heist (lab heist): by the kiosk, facing the bank
    ...(lab.on('crews') ? { crews: { x: 70, z: 50, h: 0.98, name: "EPA-gänget's spot behind Hemköp" } } : {}),   // go crews (lab crews): in the car park, looking at their gang EPA and them behind its boot
    ...(lab.on('knallen') ? { knallen: () => knallenLab ? knallenLab.meetAt() : refuse(GO_REFUSAL.NO_KNALLEN, 'Knallen is not out yet.') } : {}) });   // go knallen (lab knallen): beside him by day, at the woods' edge near Draugr by night
// ?cmd=go torget;time dusk runs those console lines once, at Start, in dev mode only (#360, docs/console.md step 7), with
// source `url`, so a hook can refuse a line from a link. Taken out of the address first, so `url` and `lab on`, which load
// the page again with its parameters, don't run them a second time
refuseSavesFromLinks(commands);   // a link can't change your saved settings or macros
let linkLines = DEV ? new URLSearchParams(location.search).get('cmd') : null;
// ?mode=hagabanan starts any player in a mode, a showcase macro (src/game/built-in-macros.ts, #1516), before ?cmd='s lines.
// It stays in the address, so a reload or a copied link starts the same mode: a mode never loads the page itself
const modeAsked = new URLSearchParams(location.search).get('mode')?.toLowerCase() ?? null;
let mode = modeAsked && MODES.includes(modeAsked) ? modeAsked : null;
if (modeAsked && !mode) console.warn(`?mode=${modeAsked} is no mode; the modes are ${MODES.join(', ')}`);
// while a link's lines run: a `time` among them is the link's hour, kept from the Time settings as ?time= is. Watched here, not
// by the lines' source, since a mode's macro runs its own lines as `script`
let runningLinkLines = false;
// A lab's code now arrives after Start (#1267), and a line such as `go knallen` refuses until it has: wait for every lab download
// first, those asked for while waiting too, then one more task, so what each download's own .then() sets up (rc, knallenLab) is in.
// The RC toys' downloads too, but only for lines that need them (`go rc`, `rc setup`, the rc-stand mode): every player fetches them
let linkLinesWaiting = false;
function runLinkLines() {
  if (linkLinesWaiting) return; linkLinesWaiting = true;
  const needsToys = linesNeedToys([mode ? 'macro ' + mode : '', linkLines ?? ''].join(';')), work = () => needsToys ? [...labWork, ...toysWork] : labWork;
  void (async () => { for (let n = -1; n !== work().length;) { const all = work(); n = all.length; await Promise.allSettled(all); await new Promise(r => setTimeout(r)); } runLinkLinesNow(); })();
}
function runLinkLinesNow() {
  runningLinkLines = true;
  try {
    if (mode) { const out = commands.execute('macro ' + mode, 'url'); if (!out.ok) console.warn(`?mode=${mode} stopped: ${out.text}`); mode = null; }
    if (!linkLines) return; const lines = linkLines; linkLines = null;   // once, whatever Start does next
    replaceSearch(withParam(location.search, 'cmd', null));
    for (const run of commands.executeLines(lines, 'url')) if (!run.outcome.ok) console.warn(`?cmd= stopped at ${run.line}: ${run.outcome.text}`);
  } finally { runningLinkLines = false; } }
fleet.registerCommands(commands, CIVILIAN_CAR_TYPES, paintsByName([...CIVILIAN_CAR_TYPES.values()].flatMap(t => specFor(t).cols)), () => view.camYaw, c => carName(c), makeRnd(crypto.getRandomValues(new Uint32Array(1))[0]!), c => { if (game.lastCar === c) game.lastCar = null; colony.hopOffCar(meshed(c)); removeCar(c); });   // car [model] [paint]; own stream, seeded per visit; the last one on the same spot goes
debugOverlay?.registerCommands(commands);
if (DEV) registerPerfCommands(commands, perf);   // perf top
registerDayCommands(commands, dayClock, dayPace, () => { daylight.apply(skyAt(dayClock, sky)); landLamps(); }, () => { linkTime = runningLinkLines; keepTimeSettings(); });   // time <hour>: the lamps land lit or dark at once; the Time settings show and keep what changed, but for a link's

// ---------- gateways: E at one switches you into a mode, a lab's after a notice (src/game/gateways.ts, #2211) ----------
// Lillebror lends you the RC toys behind Torggrillen and opens his screen, and
// Hagabanan's start gate puts you on the motocross, and Tallåsen's, inside its gates, in a Volvo on the centre spot. Leaving puts you back beside the gateway, unless the police are after you; Gripen!, a knock-out or R ends the mode where you are.
// Galne Gunnar at the range lets you into the arena, and so does his notice at Torget, which E opens to read first (#2677)
let horsesLab: HorsesLab | null = null;   // ?lab=horses, once its code is in (below)
const gilletTree = vegetation.draw.kept.find(p => p.priority === VegetationPriority.LANDMARK && Math.hypot(p.x - GILLET_TREE.x, p.z - GILLET_TREE.z) < GILLET_TREE.findM);   // the big tree Gunnar's notice is nailed to, where it is drawn; on its own post without it
const gillet = new GilletHost({ collide, get you() { return game.ride ?? player; }, get riding() { return !!game.ride; }, get isOpen() { return isOpenAt(GILLET_HOURS, hourOf(dayClock)); }, walkers: [{ list: crowd.npcs, r: PEDESTRIAN_WALL_R_M }, { list: colony.cats, r: CAT_R_M }], cars });   // Galne Gunnar keeps the pavilion through the guild's hours, and walks home to the club's cottage behind it at night (src/game/gillet-host.ts)
buildings.addBarrier(gillet);   // and his body, which you and the cars stop at, as Plåt-Pelle's
const gatewaySites: GatewaySite[] = [rcStandSite(), witnessSite(), ...(hagaStart ? [hagabananSite(hagaStart)] : []), skjutbananSite(), arenaSite(), trainingSite(), gilletNoticeSite(gilletTree?.archetype ? trunkAt({ ...gilletTree, archetype: gilletTree.archetype }, NOTE_BOARD_Y_M, HOME) : null), bossmakarnSite(), donutSite(), tallasenSite(), paddockSite(), vattenskoterSite(), prickskyttSite(), closetSite()];   // and the salon's closet, which opens the character picker (#2925)
const noteScreen = new NoteScreen({ root: $('note-screen'), behind: [$('ui'), $('kmenu'), canvas], canvas, game, get input() { return input; }, panels, handwriting: () => settings.get(SETTINGS.HANDWRITING) });   // a note open to read: Gunnar's notice, its button the arena's way in
mount(NoteScreenView, { target: $('note-screen'), props: { screen: noteScreen } });
// Janne Vegas in the pizzeria open on screen (#2999, src/game/ui/slot-machine.svelte.ts): the credit from your wallet, its games (ui/slot-games.ts) on their own stream, seeded as the trisslott's and salted apart from it; leaving pays the credit back
const slotMachine = new SlotMachine({ root: $('slot-machine'), behind: [$('ui'), $('kmenu'), canvas], canvas, game, get input() { return input; }, panels, wallet, toast, rnd: makeRnd(trisslottSeed(new URLSearchParams(location.search), () => crypto.getRandomValues(new Uint32Array(1))[0]) ^ BANDIT_SEED_SALT), calm: () => calmMotion.matches, games: SLOT_GAMES });
mount(SlotMachineView, { target: $('slot-machine'), props: { machine: slotMachine } });
function gatewayStandAt(x: number, z: number, h: number) { leaveHouse(); if (crews?.onBox) crews.climbDown(); rider.cancel(); if (actions.rideControl) actions.stepOffRide(); else if (game.ride && !commands.execute('exit', 'input').ok) actions.getOut(); standAt(player, x, z); player.speed = 0; player.h = view.camYaw = h; }   // out of the car or off the bike first, through `exit` so its hooks run, as the fleet's fallback does; on the ground beside it. Thrown off the bike, you stand up there, or the ragdoll's next step would take you back to the crash, as `go` does
const modeNow = new ModeNow();
const gateways = new Gateways({ sites: gatewaySites, player, game, labOn: id => lab.on(id as LabId), modeLoaded: id => ({ [GatewayId.RC_STAND]: !!rc && !!delivery, [GatewayId.DONUTS]: !!donuts, [GatewayId.CLOSET]: !!standIn || standInFailed, [GatewayId.PADDOCK]: !!horsesLab } as Partial<Record<GatewayId, boolean>>)[id as GatewayId] ?? true, modeFailed: id => id === GatewayId.RC_STAND && toysFailed, panelRefusal: id => (id === GatewayId.CLOSET ? lookRefusal() : null), inRoom: lab.on('multiplayer'), wanted: () => wanted.stars > 0, commands, openMenu, toast, readNote: (note, action) => noteScreen.open(note, action),
  standAt: gatewayStandAt,
  reloadWith: (id, gateway) => { location.search = withParam(withParam(withParam(withLabFlag(location.search, id as LabId, true), 'at', atParam(spotNow())), GATEWAY_PARAM, gateway), 'mode', null); },   // as `lab on` does, with the gateway to run once the page is back, and no ?mode= to set you up somewhere else first
  pending: new URLSearchParams(location.search).get(GATEWAY_PARAM), forgetPending: () => replaceSearch(withParam(location.search, GATEWAY_PARAM, null)),
  storage: () => localStorage, plate: $('mode-on'), modeNow, hostIn: s => s.gateway.id !== GatewayId.ARENA || gillet.atPost });   // Gunnar's E and ring only while he's at his post: his notice at Torget stays open
const standOnAt = (x: number, z: number) => Math.max(groundAt(x, z) + pavilionFloorAt(x, z), cottageStepAt(x, z, groundAt) ?? -Infinity);   // the ground, the range pavilion's board floor or the cottage's step, which Gunnar stands on (the player still stands in them)
const gunnarMeshes = new GunnarMeshes({ scene, host: () => gillet.host, doorway: GILLET_DOORWAY, standAt: standOnAt, sillY: cottageSillAt(groundAt), nowS: () => loop.drawnS });   // him walking, and through the cottage's door
// Pastorn strolls about in front of the church tower, and E beside her starts her conversation: her line in a bubble, your answers on the menu plate (#719, src/game/pastorn.ts)
const GO_PASTORN_M = 2.2, GO_PASTORN_SIDE_RAD = 0.6, TALK_NIGHT_DARK = 0.5, PASTORN_KERB_CLEAR_M = 0.3, PASTORN_GRAVE_ROOM_M = 0.05;   // go pastorn puts you this far from her (m), this far round from her front (rad), in her reach (PASTORN_REACH_M), looking a little past her so she isn't behind you on screen; a conversation counts it as night from half dark (the street lamps’ dark, 0–1); she keeps as far off a carriageway's edge as Dragen does (KERB_CLEAR_M in knallen-lab.ts, m), and this much room round the stones and walls beyond her body (m)
const pastornSolids = new BuildingIndex({ b: [] }), pastornAt = { x: 0, z: 0 };   // the churchyard's wall and stones and the landmarks' own solids, as the map draws them: the same for every player all day, unlike the live buildings, where houses are built
for (const { p } of standingSolids) pastornSolids.addSolid(p);
const pastornStands = (x: number, z: number) => { const near = roads.nearestRoad(x, z); if (inWater(x, z) || (near.ri >= 0 && R[near.ri].c <= RoadClass.SERVICE && near.d < PASTORN_KERB_CLEAR_M)) return false; pastornAt.x = x; pastornAt.z = z; return !pastornSolids.collide(pastornAt, PASTORN_BODY_R_M + PASTORN_GRAVE_ROOM_M); };   // off the carriageway, out of the water and clear of the graves, from the map as drawn, as Dragen's roam is (knallen-lab.ts); collide moves the point it is given, hence the scratch
const showTalk = (talk: TalkStep | null, who: Talker) => { if (!talk) { if (menuPlate.menuKind === TALK_MENU_KIND) closeMenu(); return; } menuPlate.openMenu(TALK_MENU_KIND, esc(who.name), [...talk.answers.map((a, i): [string, string] => [String(i + 1), '<span lang="sv">' + esc(a.line.sv) + '</span>']), [MenuKey.NO, '<span lang="sv">Hej då</span>']], k => { if (k === MenuKey.NO) talks.end(); else { const o = commands.execute(TalkCommand.ANSWER + ' ' + k, 'panel'); if (!o.ok) toast(o.text, 3); } }, () => who.stillHere()); };   // their name as the plate's title (their line is in their bubble, and a screen reader hears it once from there), your answers on 1–3, marked Swedish for a screen reader's voice, Esc to leave; walking away closes it
const talks = new Talks({ memories: new TalkMemories(() => localStorage), facts: { [Fact.NIGHT]: () => streetLamps.dark >= TALK_NIGHT_DARK, [Fact.STARS]: () => wanted.stars }, roll: makeRnd(719), speech, show: showTalk, showing: () => menuPlate.menuKind === TALK_MENU_KIND, run: line => commands.execute(line, 'panel') });   // the conversation going on now, whoever it is with (dialogue/talks.ts), and its `answer`
talks.registerCommands(commands);
const pastornTalk: Pastorn = new Pastorn({ you: () => (game.ride ?? player), onFoot: () => !game.ride && !places.inside && !isDown(knockdown), riding: () => !!game.ride, inside: () => !!places.inside, knockedDown: () => isDown(knockdown), offFirst: () => actions.offFirst, talks, canStand: pastornStands });
pastornTalk.registerCommands(commands);
buildings.addBarrier(pastornTalk);   // her body, which you, the crowd and the cars stop at, as Galne Gunnar's
const pastornMeshes = new PastornMeshes({ scene, pose: () => pastornTalk.pose, talking: () => pastornTalk.talking, groundAt, nowS: () => loop.drawnS });   // her strolling, and talking with her hand up
placeGatewayHosts({ scene, sites: gatewaySites.filter(gateways.shows), groundAt: standOnAt }); // what shows to you: in a room, a lab's gateway only with its lab on
placeNoteBoards({ scene, sites: gatewaySites.filter(gateways.shows), groundAt, doc: document });   // the notes pinned up at their gateways: Gunnar's at Torget

// ?lab=donuts: the raggare's donut challenge on the car park (src/game/donut-lab.ts, the rules in sim/donuts.ts)
let donuts: DonutLab | null = null;
if (lab.on('donuts')) labLoad(import('./donut-lab')).then(m => { const made = new m.DonutLab({ stage: $('stage'), lot: D.pa?.find(p => p.i === DONUT_LOT_ID)?.p ?? [], car: () => (game.inCar && game.pcar ? game.pcar : null), records }); donuts = made; loop.addStepUpdate(() => { donuts?.step(); returnDonutLoan(); }); }).catch(err => console.warn('Lab: donuts failed', err));

// ---------- pickups: items lying in the village, which E takes into your hands (src/game/sim/pickups.ts, #339) ----------
// each waits at its spot while you don't own its item: the shovel, against the house in the middle of Torget
const pickups: readonly Pickup[] = [SHOVEL_PICKUP];
const pickupProps = new PickupProps(scene, pickups, groundAt);
const ownsItem = (item: string) => countOf(game.inventory, item) > 0;
const nearPickup = () => (game.ride ? null : pickupInReach(pickups, ownsItem, player.x, player.z));
const itemName = (item: string) => items.get(item)?.name ?? item;
const takeOffers = new Map(pickups.map(p => [p.item, { label: 'Take the ' + itemName(p.item).toLowerCase(), run: 'pick-up' }])); // each pickup's offer to E and the prompt (interactions.ts), built once: the prompt asks every frame
function takePickup() { const p = nearPickup(); if (!p) return false; give(items, game.inventory, p.item); hold(items, game.inventory, p.item); inventoryChanged(p.item); toast(itemName(p.item) + ': yours. ' + (coarse ? `Tap ${itemName(p.item)}, top right, to put it away.` : LAB_KEYS.HOLSTER.label + ' puts it away.')); return true; }

// ---------- the range's weapon table: its guns on the pavilion's bench, each while you don't have it (src/game/sim/weapon-table.ts) ----------
// E in front of one borrows it (`practice <weapon>`), and the one you had goes back on the table
const weaponTable = new WeaponTable(scene, WEAPON_TABLE, groundAt(PAVILION.x, PAVILION.z) + PAVILION.benchTopM, PAVILION, new GunsInHand(false), RANGE_YAW);   // turned with the range; no shadows: they lie under the roof
// a gun is off the table while you have it, and for a character who has another in its place (Kaparen's Tysta Tora and
// Entrahaken); none is offered while the range would refuse to lend it: in a car, or with the police after you. In a round it
// lends too, so you can change guns as you shoot
const offTable = (item: string) => ownsItem(item) || !pickadoll.canBorrow(item);
const nearTableGun = () => (game.ride || wanted.stars > 0 ? null : pickupInReach(WEAPON_TABLE, offTable, player.x, player.z));
const borrowOffers = new Map(WEAPON_TABLE.map(p => [p.item, { label: 'Borrow the ' + (WEAPONS.find(w => w.id === p.item)?.name ?? p.item), run: 'practice ' + p.item }])); // built once: the prompt asks every frame; the names from the weapons' list, as their items are registered later

// ---------- the menu: Esc or the Menu button stops the game and shows its tabs (src/game/pause-menu.ts, #1471) ----------
const pause = new PauseMenu({ root: $('pause'), resumeEl: $('resume'), tabsEl: $('menu-tabs'), panelsEl: $('menu-panels'), titleEl: $('menu-title'), subtitleEl: $('menu-subtitle'), canvas, behind: [$('ui'), $('kmenu')], game, get input() { return input; }, panels, storage: () => localStorage });
// Play: where you are and how you stand in its header line, this run's counts, and where you can go
pause.addTab({ id: MenuTab.PLAY, title: 'Play', icon: PlayIcon,
  subtitle: () => [hud.street, hud.clockLabel, wanted.stars ? `Wanted, ${wanted.stars} ${wanted.stars === 1 ? 'star' : 'stars'}` : 'Not wanted'].join(' · '),
  mount: el => { mount(PlayPanel, { target: el, props: { tabs: pause.tabs, counts: playCounts, mode: modeNow, leaveMode: () => { pause.resume(); gateways.leave(); },
    backToTorget: () => { pause.resume(); actions.backToTorget(); },
    openCharacters: lab.on('characters') ? () => { pause.resume(); const why = lookHud.tryOpen(BuilderTab.CHARACTERS); if (why) toast(why, 2); } : null } }); } });   // with ?lab=characters, a way to the picker without the console (#1872)
pause.addTab({ id: MenuTab.SETTINGS, title: 'Settings', icon: SettingsIcon, mount: el => { mount(SettingsPanel, { target: el, props: { settings, all: shownSettings(id => lab.on(id)), reload: () => location.reload() } }); } });
// Lab: every experiment with a switch (#1678); a switch loads the page again with ?at=, as the console's `lab on` does
pause.addTab({ id: MenuTab.LAB, title: LAB_TAB_TITLE, icon: FlaskConical, mount: el => { mount(LabPanel, { target: el, props: { lab,
  switchTo: (id: LabId, on: boolean) => { const o = commands.execute(`lab ${on ? 'on' : 'off'} ${id}`, 'panel'); if (!o.ok || !o.reloads) toast(o.text, 2); return o.ok && o.reloads === true; } } }); } });   // the lab command, as the console's: its refusals and hooks apply
// Help: the intro card's controls, the one list of them; #1472 reads them from the input in use and links to the wiki
pause.addTab({ id: MenuTab.HELP, title: 'Help', icon: CircleQuestionMark, mount: el => { el.append($('card').querySelector('dl')!.cloneNode(true)); } });
// About: what it is drawn with and the build, then the intro card's credits and map attribution
pause.addTab({ id: MenuTab.ABOUT, title: 'About', icon: Info, mount: el => {
  const about = el.appendChild(document.createElement('div'));
  about.id = 'pause-about';
  mount(AboutPanel, { target: about, props: { renderer: drawnWith, build: __BUILD__ } });
  const credits = $('credits').cloneNode(true) as HTMLElement;   // by its id: with ?net=relay the join notice above Start is the card's first .fine line
  credits.removeAttribute('id');
  el.append(credits);
} });
$('build').textContent = __BUILD__;
// The map already pauses the game; opening the pause menu under it would make closing the map lock the mouse over the menu.
pauseWhenHidden(document, { open: (lockLost, tab) => { if (!mapOverlay.open && !inventoryScreen.isOpen && !modeSetup.isOpen && !noteScreen.isOpen && !slotMachine.isOpen && !buildMode.active) pause.open(lockLost, tab); } });   // the map, the bag, a setup screen and build mode pause the game already; a pause menu over them would resume it under them
$('menu').addEventListener('click', () => { if (!buildMode.active) pause.open(); });

// ---------- sound: the library's patches played as Web Audio (src/game/audio/, #580) ----------
// the audio context is made by the first click once the game has started, which is Start's own: a browser lets sound begin
// only from a gesture, and with sound off in the settings nothing is made at all
const mixer = new Mixer(); mixer.master.volume = settings.get(SETTINGS.VOLUME);
const soundBank = new SoundBank(SOUNDS);   // the sounds as the console's `sound` commands have changed them
// The game's sound is playback, as a video's is: without it an iPhone's silent switch mutes the game (Safari 16.4+;
// elsewhere audioSession isn't there, and nothing changes)
const playbackContext = () => {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  return new AudioContext();
};
const sounds = new SoundPlayer({ sounds: soundBank.patches, mixer, makeContext: playbackContext, budget: coarse ? VOICE_BUDGET.PHONE : VOICE_BUDGET.DESKTOP, rnd: makeRnd(5800) });
sounds.enabled = settings.get(SETTINGS.SOUND);
registerSoundCommands(commands, soundBank, sounds);   // sound play click, sound set …, sound copy
// the music: one slot a mode or a minigame asks for (src/game/audio/music.ts, #1749), on its own bus at the Music setting
const music = new MusicPlayer({ pieces: PIECES, sound: sounds, mixer, maxVoices: coarse ? MUSIC_VOICES.PHONE : MUSIC_VOICES.DESKTOP });
music.volume = settings.get(SETTINGS.MUSIC);
registerMusicCommands(commands, PIECES, music);   // music play scale, music stop
settings.watch(SETTINGS.MUSIC, share => { music.volume = share; });
// the switch's own sound: switched on, it plays once sound is; switched off, sound goes once its clunk has been heard,
// which a tap or a key press only starts at the click that turns it off. On again before then, and it stays on
const TOGGLE_SOUND_MS = 150;   // the toggle-off clunk's length, with its release
let soundOffTimer: ReturnType<typeof setTimeout> | undefined;   // the pending switch-off; a later change cancels it, so it can't cut that change's clunk
settings.watch(SETTINGS.SOUND, on => {
  clearTimeout(soundOffTimer);
  if (on) { sounds.enabled = true; sounds.play(SOUND.TOGGLE_ON); music.wake(); return; }
  soundOffTimer = setTimeout(() => { if (!settings.get(SETTINGS.SOUND)) sounds.enabled = false; }, TOGGLE_SOUND_MS);
});
settings.watch(SETTINGS.VOLUME, share => { mixer.master.volume = share; });
document.addEventListener('visibilitychange', () => { if (document.hidden) sounds.hush(); else sounds.wake(); });
// A button clicks and a switch plucks, higher as it goes on than off; the touch pad's buttons, the game's controls held down,
// make no sound. `pressed`: the mouse button has gone down on it and the browser's click is still to come, so a switch hasn't
// changed yet, and a press anywhere on its label counts. At the click itself only the switch counts: a click on a label is
// followed by the switch's own.
const SWITCH = 'input[type=checkbox]';
function soundAt(el: EventTarget | null, pressed: boolean): SoundId | null {
  if (!(el instanceof Element) || el.closest('#pad')) return null;
  const toggle = el.closest<HTMLInputElement>(SWITCH) ?? (pressed ? el.closest('label')?.querySelector<HTMLInputElement>(SWITCH) : null);
  if (toggle) return toggle.disabled ? null : toggle.checked !== pressed ? SOUND.TOGGLE_ON : SOUND.TOGGLE_OFF;
  return el.closest('button:not(:disabled)') ? SOUND.CLICK : null;
}
// With a mouse the sound comes as the button goes down, as a real switch's does: the browser's click comes when it is let go, a
// tenth of a second later, which is heard as a delay. A tap and a key press sound on the browser's click, the first moment a
// browser lets them.
let soundedOnPress = false;   // the press already made its sound, so the browser's click for it stays quiet
// the press on Start makes the audio context, so it is running by the time Start is let go; before that nothing is made
document.addEventListener('pointerdown', e => { const sound = e.pointerType === 'mouse' && (game.started || e.target === $('go')) ? soundAt(e.target, true) : null; soundedOnPress = !!sound; if (!sound) return; sounds.unlock(); sounds.play(sound); });
document.addEventListener('keydown', () => { soundedOnPress = false; });   // Enter or Space on a button gives a click with no press before it
// a click anywhere also wakes a context the browser put to sleep (iOS, after a call). On document, so Start's own listener has
// started the game first
document.addEventListener('click', e => { if (!game.started) return; sounds.unlock(); const sound = soundedOnPress ? null : soundAt(e.target, false); if (sound) sounds.play(sound); });

// ---------- inventory: I or the Bag plate pauses and shows what you own, to hold or stow (src/game/inventory-screen.svelte.ts, #713) ----------
const inventoryScreen = new InventoryScreen({ root: $('inventory'), behind: [$('ui'), $('kmenu'), canvas], canvas, game, items, get input() { return input; }, panels, run: line => commands.execute(line, 'panel'), inGarage });
mount(InventoryScreenView, { target: $('inventory'), props: { screen: inventoryScreen } });
const modeSetup = new ModeSetupScreen({ root: $('mode-setup'), behind: [$('ui'), $('kmenu'), canvas], hud: [$('ui'), $('prompt'), $('toast')], canvas, game, get input() { return input; }, panels, run: line => commands.execute(line, 'panel'), say: msg => toast(msg), startItemPreview: startGunPreview, itemsOffered: items => pickadoll.wantPicturesOf(items), frameStage: clear => { if (clear) { const c = canvas.getBoundingClientRect(), w = c.width, h = c.height; camera.setViewOffset(w, h, w / 2 - (clear.x - c.left + clear.w / 2), h / 2 - (clear.y - c.top + clear.h / 2), w, h); } else camera.clearViewOffset(); loop.redraw(); } });   // a mode's setup screen before it starts: the arena's first; its loadout's guns in 3D; a staged one (Lillebror's) centres the view in the part its card leaves clear
mount(ModeSetupScreenView, { target: $('mode-setup'), props: { screen: modeSetup } });
mount(InventoryButton, { target: $('tr'), anchor: $('menu'), props: { screen: inventoryScreen } });   // beside Menu, once you own something

// ---------- the minimap's layers: what it shows, each a setting, switched by the Map layers button at its foot (src/game/minimap-layers.ts) ----------
const minimapLayers = layersShown(layer => settings.get(minimapSetting(layer)));   // read by the HUD every frame
for (const layer of Object.values(MinimapLayer)) settings.watch(minimapSetting(layer), on => { minimapLayers[layer.id] = on; });
const minimapLayersMenu = new MinimapLayersMenu({ panels, settings, canvas, get input() { return input; }, get started() { return game.started; }, get mapHidden() { return arena.inTrainingRoom; } });
const minimapZoom = new MinimapZoom(settings);   // the `minimap-zoom` setting, read by the HUD every frame, as its buttons and keys (below) step it
mount(MinimapLayersButton, { target: $('minimap-rim'), props: { menu: minimapLayersMenu } });
mount(MinimapZoomButtons, { target: $('minimap-rim'), props: { zoom: minimapZoom } });   // + and − on the ring, a pair below the layers button; after it, so Tab goes round the ring clockwise
const WEAPON_IDS: ReadonlySet<string> = new Set(WEAPONS.map(w => w.id)); // read every frame by the plate: built once
const handsPlate = new HandsPlate({ button: $('hands') as HTMLButtonElement, items, inventory: game.inventory, shownElsewhere: id => WEAPON_IDS.has(id), riding: () => !!game.ride, run: line => { commands.execute(line, 'input'); canvas.focus(); }, say: line => hud.say(line), key: LAB_KEYS.HOLSTER });   // what you hold or last put away, which a tap takes out or puts away, as H does (#1313)

// ---------- input: keys, mouse look and the touch controls (src/game/input.ts) ----------
// the windows over the game see each key first, the one on top before the others (src/game/panels.svelte.ts)
// M: the map over the game (#707): the minimap's ground, full screen, with the game paused (src/game/map-overlay.ts)
// the waypoint is set on that map (a tap) and the minimap points to it (src/game/waypoint.ts)
const waypoint = new Waypoint(BOUNDS);
registerWaypointCommand(commands, waypoint);
const mapOverlay = new MapOverlay({ doc: document, ground: tex2d, Px, Pz, K, bounds: BOUNDS, paintOverWater: ctx => { ground.paintBridgeRoads(ctx); ground.paintJetties(ctx); }, lockMouse: () => input.lockMouse(), target: () => (game.ride ?? player),
  places: () => mapPlaces, waypoint, onChange: open => { for (const el of [$('ui'), $('kmenu')]) el.inert = open; game.paused = open || pause.isOpen; } });   // #ui and the kiosk menu are inert under the map, as under the pause menu, so it can't open beneath it
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);   // an iPad with a keyboard says Macintosh too: Option crouches as well as Z (car-keys.ts)
const input: Input = new Input({ win: window, doc: document, canvas, $, coarse, altIsOption: isMac, menuKey: panels.takeKey, keyTaken: code => consoleOwnsKey(code) || menuOwnsKey(code) || code === INVENTORY_KEY.CODE || code === LAYERS_KEY.CODE, keyShared: menuSharesKey,
  get started() { return game.started; }, get mapOpen() { return mapOverlay.open; }, map: () => { if (mapOverlay.open || !inGarage()) mapOverlay.toggle(); },   // the garage tells the store it's open a frame late, so M in that frame is refused here
  action: () => { if (loop.isDiving) return; if (!colony.wand && conny?.slam()) { powerMoves?.letGo?.(); return; } action(); }, respawn: () => actions.backToTorget(), rain: () => cashRain.makeItRain(), toggleView: () => { if (!inGarage()) cockpit.toggle(); },   // what E does stops an emote (Actions.action, #296), and in the air ?character=conny's slams him down instead (#1527), once the wand is put away, as it was first before the offers, and never mid-dive (#2603), whose E would arm a slam that lands on the lake bed
  jump: () => { if (bikeRider.takeSpace()) return; if (jumpOk()) game.jumpQ = true; },   // on the motocross Space hops the bike; else queue only where a jump can start (see jumpOk)
  look: (dx, dy) => { if (game.paused) return; // a drag that began before the pause would turn the camera all at once on Resume
    if (pickadoll.wheelLook(dx, dy)) return;   // the weapon wheel points with the raw move: up is up, whatever invert Y says
    const lookSpeed = settings.get(SETTINGS.LOOK_SPEED); dx *= lookSpeed;
    if (gunBench.spin(dx, lookSpeed * (settings.get(SETTINGS.INVERT_LOOK) ? -dy : dy))) return;   // at the range's gun bench: turn the gun in the vise round, and tip it, before a cat's wand left out
    if (colony.wand && !inGarage() && !player.speed) { steerWand(colony.wand, player, dx, dy * lookSpeed, view.camYaw); return; }   // playing with your cat, the camera holds still and your look moves the wand like a pointer: up is further, whatever invert Y says; walking on with it, your look turns the camera to steer by, as ever (#1906)
    dy *= settings.get(SETTINGS.INVERT_LOOK) ? -lookSpeed : lookSpeed;
    if (inGarage()) { garage.spin(dx); view.camPitch = clamp(view.camPitch + dy * 0.002, 0.1, 0.5); return; }   // turn the car, tilt the camera a little
    if (rc?.building) { rc.spinWorkshop(dx, dy); return; }   // an RC toy's build mode: round the toy, and tilt
    if (pickadoll.aimLook(dx, dy)) return;
    if (firstPerson.look(dx, dy)) return;
    if (rc?.aiming) { rc.aimBy(dx * LOOK_YAW_K, dy * LOOK_PITCH_K); return; }   // flying the RC plane with the mouse: it points where to fly (the camera follows the aim)
    if (game.ride || rc?.steering) { view.lookOff = wrap(view.lookOff + dx * LOOK_YAW_K); view.lookIdle = 0; } else view.camYaw = wrap(view.camYaw + dx * LOOK_YAW_K);   // steering a toy looks round it as in a car
    view.camPitch = clamp(view.camPitch + dy * LOOK_PITCH_K, CAM_PITCH_MIN_RAD, CAM_PITCH_MAX_RAD); },
  zoom: (f, at) => { if (buildMode.active) { buildMode.zoomBy(f, at); return; }   // build mode's camera, toward the pointer
    if (!pickadoll.zoomScope(f) && !(!inGarage() && cockpit.zoom(f)) && !firstPerson.zoom(f)) cameraRig.zoom(f); },   // through a weapon's scope the wheel zooms the scope; at the closest camera it enters the driver's seat in a car, first person on foot
  lockLost: () => pause.open(true), pause: () => pause.open() });
const { keys, joy } = input;

// ---------- HUD (src/game/hud.ts) ----------
// the getters are read when the HUD uses them, so they can name things that change during play
// the way along the roads to the waypoint, planned again when it moves off course (src/game/route-guide.ts)
const routeGuide = new RouteGuide(roads.lines);
const hud: Hud = new Hud({ get canChangeView() { return cockpit.offered; }, $, ground: tex2d, Px, Pz, K, paintOverWater: ctx => { ground.paintBridgeRoads(ctx); ground.paintJetties(ctx); }, roads, labels: D.labels, cars, places: mapPlaces, layers: minimapLayers, get ostkaka() { return lyingOstkaka(); },
  get stars() { return wanted.stars; }, get pcar() { return game.pcar; }, get blink() { return loop.blink; }, get kr() { return wallet.kr; }, clock: dayClock, waypoint, get inCar() { return game.inCar; }, guide: routeGuide, get paused() { return game.paused; }, get titleCardUp() { return game.titleCardShowT > 0; }, get toyReach() { return rc?.reach ?? null; }, get minimapZoom() { return settings.get(SETTINGS.MINIMAP_ZOOM); } });   // toyReach: steering an RC toy, the minimap follows it, zooms out to its remote's range and darkens past it; minimapZoom: the + and − on its ring, and its keys
// a declaration, not a bound const, so the sections above can pass toast on before the HUD exists
function toast(msg: string, secs?: number, cls?: string) { hud.toast(msg, secs, cls); }
const drawStars = hud.drawStars.bind(hud), drawMini = hud.drawMini.bind(hud), updateSign = hud.updateSign.bind(hud);
drawStars();
function drawHealth() { hud.drawHealth(health.hp, game.inCar && game.pcar ? game.pcar.dmg : null); }
// the title card (Gripen!, Däckad!) stays on screen secs, and holds you still for TITLE_CARD_S of them at most
function titleCard(title: string, msg: string, secs = TITLE_CARD_S) { hud.showTitleCard(title, msg); game.titleCardT = Math.min(secs, TITLE_CARD_S); game.titleCardShowT = secs; loop.dropLater(); }   // what was waiting to be said no longer fits where the card puts you

// ---------- coordinates under the minimap: ?debug=coords or the console's coords, a tap copies an ?at= link (src/game/coords-line.ts) ----------
const coordsLine = new CoordsLine({ el: $('coords'), roads, where: spotNow, location, clipboard: navigator.clipboard, shown: showsDebugView(DEBUG_PARAM, DebugView.COORDS) });
registerCoordsCommands(commands, coordsLine);

// ---------- stealing and getting caught (the wanted level and the police: src/game/police.ts) ----------
// the driver of a car you take is thrown out of their door: one of the crowd, knocked over, and angry once up (#1763: src/game/thrown-driver.ts)
const driverOut = (c: Car) => { throwDriver(c, { crowd, ragdolls, collide, inWater }); };
// what E does, and putting you back on your feet after Gripen! or a knock-out (src/game/actions.ts)
const bassBoxSeat = { get on() { return !!crews?.onBox; }, get mode() { return crews?.yourMode ?? BassBoxMode.MUSIC; }, near: () => !!crews?.boxNear(), climb: () => { crews?.climbOn(); }, leave: () => crews?.climbDown(), switchMode: () => { const said = crews?.switchMode(); if (said) toast(said, 2); } };   // lab crews: a parked car's bass box you climb onto and fire yourself (#2140)
const tookParkedSeen = () => witnessesSee()?.deed(DeedKind.CAR_TAKEN) ?? false;   // whether anyone saw you take a parked car
const actions: Actions = new Actions({ get tookParked() { return witnessesSee() ? tookParkedSeen : null; }, bassBoxSeat, game, view, player, cars, places, wanted, health, stamina, wallet, kioskBack, commands, menuOpen: () => panels.screenOpen, plateOpen: () => panels.isOpen(PanelId.MENU_PLATE), closeMenu, showPlayer: v => { player.mesh.visible = v; }, nearPlace, openSkroten: skroten.open, nearOwner: () => skroten.nearOwner(nearestCar()), talkToOwner: () => { yardOwner.listen(); skroten.talk(); }, nearDog: () => yardDog.canPet(pelleOut(), nearestCar()), petDog: yardDog.pet, nearRange: () => gallery.offerLabel(), offerCar: skroten.offerCar, enterHouse, leaveHouse, nearCat, catFirst, openOwnCat, petCat, openKiosk, collide, inWater, placeCar, rnd, pick, toast, carName,
  spokenName: c => vehicleVisuals.definition(meshed(c))?.spokenName, driverOut, decks: { onDeck: (x, z) => jetties.onDeck(x, z), offDeck }, replaceTaken: (c, p) => fleet.replaceTaken(c, p), drawStolen: () => { playCounts.stolen = game.stolen; }, stowForCar: stowTool, stowAll, knockOff: (dx, dz, hp) => { knockPlayer(dx, dz, hp); }, drawHealth, titleCard, radio: radioSays, sayLater: line => loop.sayLater(line), pickLine,
  get remote() { return rc; }, settleMoves: () => { standUp(knockdown); rider.cancel(); conny?.settle(); lillebror?.settle(); }, get knockedDown() { return isDown(knockdown) || rider.down; }, gateway: { get offer() { return gateways.offer; }, press: () => gateways.press() }, gunBench: { get offer() { return gunBench.offer; } }, rangeTable: { get offer() { const p = nearTableGun(); return p ? borrowOffers.get(p.item) ?? null : null; } }, pickup: { get offer() { const p = nearPickup(); return p ? (takeOffers.get(p.item) ?? null) : null; }, press: takePickup }, person: { near: () => crowd.nearestToTalk(player.x, player.z), talk: () => { const n = crowd.nearestToTalk(player.x, player.z); return (n && crowd.talkTo(n)?.sv) ?? null; } }, get kioskSide() { return kioskFront(); }, get wandOut() { return !!colony.wand; }, endWand: why => colony.endWand(why), skrotenHere: () => skroten.here(), skrotenBuys: () => skroten.buys(), skrotenLiftRepairKr: () => skroten.liftRepairKr(), skrotenDeals: () => skroten.deals(), coarse, get inDriverSeat() { return cockpit.inside; }, get hasDriverSeat() { return cockpit.offered; }, respawned: () => { crews?.calm(); if (rc?.lent) commands.execute('rc back', 'input'); gateways.end(); witnessLab?.forget(); witnessRings?.forget(); walkBounds = BOUNDS; }, caught: () => { heist?.caught(); if (rc?.lent) commands.execute('rc back', 'input'); gateways.end(true); }, abandonHeist: () => heist?.abandoned() });   // Gripen!, R or a knock-out hands the RC toys back to Lillebror, in his mode or not (?mode=rc-stand lends them outside it); a respawn or a car puts you down: ?character=conny's slam or ?character=lillebror's burst under way ends there, not at Torget (#1527, #1538); Gripen!, R or a knock-out ends a night heist (lab heist): Ängeln goes back (Actions.respawn puts the cat wand away)
const { nearestCar, action, busted, knockedOut } = actions;
actions.registerCommands(commands);   // enter, exit: what E runs at a car
// ---------- pant: empty cans lying about the village, walked over into your bag, fed into the pantmaskin at Hemköp (src/game/sim/cans.ts, sim/pant.ts, pant.ts, render/can-meshes.ts) ----------
// a can's reach rule stays in sim/cans.ts until it becomes one of the drops' walk-over kinds (#2829); who can take one is canWalkOver, below, which the drops share
const canField = rollCans(canDayOf(dayClock.real)), canProps = new CanProps(scene, CAN_SPOTS, groundAt, document, { calm: () => calmMotion.matches, sunUp: () => daylight.sunIntensity > 0 });
let canFullAt = -1;   // the spot a full bag last left a can at: you're told once, not every step you stand on it
const pantFace = new PantFace(document);
placePantMachine(scene, pantFace, PANT_MACHINE_AT, groundAt);
const pantSoundAt = { x: PANT_MACHINE_AT.x, y: groundAt(PANT_MACHINE_AT.x, PANT_MACHINE_AT.z) + 1, z: PANT_MACHINE_AT.z };   // the hole, where the cans go down
const pantNow: { hour: number; weekday: Weekday } = { hour: 0, weekday: weekdayOf(dayClock.real) };   // the clock as the machine asks it each frame, without a new object each time
const pantmaskin = new Pantmaskin({ game, player, wallet, now: () => { pantNow.hour = hourOf(dayClock); pantNow.weekday = weekdayOf(dayClock.real); return pantNow; }, rnd: makeRnd(PANT_SEED), toast, openMenu, clunk: () => sounds.play(SOUND.PROP_TIN, { [GAME_INPUT.IMPACT]: 0.3 }, pantSoundAt), cansChanged: () => inventoryChanged(TOMBURK.id) });   // rnd: the spit-back roll's own stream
pantmaskin.registerCommands(commands);   // pant, pant receipt, pant donate: what E runs at the machine
registerCanCommands(commands, canField, player);   // cans, cans here: the pant mode lays some round Torget
actions.interactions.add(pantmaskin.interaction);
actions.interactions.add(pastornTalk.interaction);   // E beside Pastorn: talk-pastorn
// macro: lines saved under a name; storage is a getter, as for the pause menu: reading localStorage can throw
const macros = new Macros(() => localStorage, gateways);   // a mode's macro shows its plate, as its gateway does (#2220)
macros.registerCommands(commands);
if (DEV) { const told = macros.tellRenamed(); if (told) devcon.print(told); }   // only where the console can be opened to read it
// ---------- character builder (#18): `look` opens it, you stand still and the camera comes round to your front (src/game/look-builder.ts, look-builder-hud.ts, render/look-body.ts) ----------
const appearance = new AppearanceStore(() => localStorage);   // a getter: reading localStorage throws where site data is blocked
const records = new RecordsStore(() => localStorage);   // the best scores and times (#1747), the same way
const diveRun = new DiveRun({ records, toast });   // a dive off Slättsjön's diving tower said and kept (#2603, src/game/dive-run.ts)
const diveAt = { x: 0, y: 0, z: 0 };   // where the last dive went in, for its splash's sound
function diveFinished(r: DiveResult, fromM: number, x: number, z: number) { diveRun.finish(r, fromM); diveAt.x = x; diveAt.y = tower.level; diveAt.z = z; diveSplash(puffs, x, tower.level, z, r.kind, calmMotion.matches, dmgRnd); sounds.play(r.kind === DiveKind.CLEAN ? SOUND.DIVE : r.kind === DiveKind.MAGPLASK ? SOUND.MAGPLASK : SOUND.SPLASH, { [GAME_INPUT.IMPACT]: r.kind === DiveKind.CLEAN ? 0.5 + r.score / 20 : 1 }, diveAt); }   // a dive into the water (#2603): said, kept, seen and heard
const lookBuilder = new LookBuilder({ look: appearance.load(), save: look => appearance.save(look), playingAs: character });   // with ?lab=characters, a Characters tab first (#1872)
let standIn: StandIn | null = null;   // with ?lab=characters, the character you look at in the builder stands in your place (#1875)
let standInFailed = false;   // its load failed: the closet opens the picker without it rather than wait for it forever
let lastPreview: Parameters<StandIn['show']> | null = null;   // replayed once the stand-in's code has loaded: the builder only previews on a pick or a tab change
if (lab.on('characters')) labLoad(import('./render/stand-in')).then(m => { standIn = new m.StandIn({ scene, own: player.mesh, boxBodies: hasWearParam }); if (lastPreview) standIn.show(...lastPreview); }).catch(err => { standInFailed = true; console.warn('Lab: characters failed', err); });
function lookRefusal() { return game.ride ? actions.offFirst : places.inside ? 'Go outside first.' : colony.wand ? 'Put the wand away first.' : null; }   // why the builder can't open now: its `look` command's rule, which the closet's gateway asks before it turns you
const lookHud = new LookBuilderHud({ root: $('look'), body: document.body, builder: lookBuilder, panels, commands, preview: (who, look) => { lastPreview = [who, look]; standIn?.show(who, look); }, dress: look => { if (!connyBody && !lillebrorBody && !kaparen) { dressPerson(player.mesh, look, lab.on('characters')); wornItems?.place(); } },   // Conny's and lillebror's colours are their own (#1533, #1540), and Kaparen's body has no box person's parts to repaint (#1484)
  playAs: who => { const o = commands.execute(`play-as ${who}`, 'panel'); if (!o.ok || !o.reloads) toast(o.text, 2); },   // the console's play-as, as the Lab tab runs lab on: its refusals and hooks apply
  refusal: lookRefusal,   // the wand's string would hang beside a stand-in; playing Kaparen, Conny or lillebror, Your look keeps the look for when you play yourself
  turnCamera: () => { view.camYaw = wrap(player.h + Math.PI); } });   // walking forward faces you the camera's way, so half a turn faces it
// the barber chair in the salon on Torget (#2924, src/game/salon.ts): E sits you facing the mirror, with the builder on your hair only, for HAIRCUT_KR
salon = new Salon({ room: salonRoomBox, game, get isOpen() { return salonOpen(); }, player, wallet, asYourself: playingAs === Playable.YOU, get knockedDown() { return isDown(knockdown) || rider.down; }, builder: lookBuilder, standAt: (x, z, h) => { standAt(player, x, z); player.speed = 0; player.h = view.camYaw = h; },
  sit: on => { if (on) startEmote(player, EmoteId.SIT); else player.emote = null; }, openBuilder: session => lookHud.tryOpen(undefined, session), closeBuilder: () => lookHud.close() });
salon.registerCommands(commands);   // barber-chair: what E runs at the chair
actions.interactions.add(salon.interaction);
// the two Janne Vegas machines in the pizzeria (#2999, src/game/janne-vegas.ts): E at either opens its screen, within PIZZERIA_HOURS
const janneVegas = new JanneVegas({ game, get isOpen() { return pizzeriaOpen(); }, get knockedDown() { return isDown(knockdown) || rider.down; }, player, wallet, get screenOpen() { return panels.screenOpen; }, open: id => slotMachine.open(id) });
janneVegas.registerCommands(commands);   // janne-vegas [a|b]: what E runs at a machine
actions.interactions.add(janneVegas.interaction);
// play-as <character>, with ?lab=characters: loads the page again as them, where you stand, as lab on does
if (lab.on('characters') && character) labLoad(import('./play-as')).then(m => m.registerPlayAs(commands, { playingAs: character, reloadAs: who => { location.search = withParam(withParam(location.search, CHARACTER_PARAM, who), 'at', atParam(spotNow())); } })).catch(err => console.warn('Lab: characters failed', err));
// T: a tuned EPA-traktor's switch under the wheel (src/game/sim/upgrades.ts)
function flipLimiterSwitch() { const said = flipLimiter(game.inCar ? game.pcar : null); if (said) toast(said, 2.5); }
input.addControl({ codes: ['KeyT'], press: flipLimiterSwitch }).hold($('p-limiter'));   // a control: no flip with a menu or the console open
// J: the hydraulics' hop, drawn only (src/game/hop.ts, render/body-motion.ts)
input.addControl({ codes: ['KeyJ'], press: () => hopIfFitted(game.inCar ? game.pcar : null, c => bodyMotion.hop(meshed(c))) }).hold($('p-hop'));   // a control: no hop with a menu or the console open
// Z (and Option on a Mac) crouches you on foot while held (player.ts, car-keys.ts): never Ctrl, where Ctrl+W, crouched and
// walking, closes the tab. The arena's touch button keeps you down until tapped again, as Aim does: a held one
// would take the thumb that looks and fires
const crouchControl = input.addControl({ codes: isMac ? [...CROUCH_KEY.OPTION_CODES, CROUCH_KEY.CODE] : [CROUCH_KEY.CODE] });
const crouchButton = $('p-crouch');
let isCrouchKept = false;
function keepCrouch(isKept: boolean) { isCrouchKept = isKept; crouchButton.setAttribute('aria-pressed', String(isKept)); }
crouchButton.setAttribute('aria-keyshortcuts', CROUCH_KEY.ARIA);   // Z only: Option alone, which crouches on a Mac, is no shortcut to announce
crouchButton.addEventListener('click', () => keepCrouch(!isCrouchKept));
input.addControl({ codes: [BASS_BOX_KEYS.POWER.CODE], press: () => { const said = flipBassBox(game.inCar ? game.pcar : null); if (said) toast(said, 2.5); } });   // K: the bass box's music off and on; no touch button, the pad is full in an EPA
input.addControl({ codes: [BASS_BOX_KEYS.DOWN.CODE], press: () => { const said = turnBassBox(game.inCar ? game.pcar : null, -1); if (said) toast(said); } });   // , and .: its volume
input.addControl({ codes: [BASS_BOX_KEYS.UP.CODE], press: () => { const said = turnBassBox(game.inCar ? game.pcar : null, 1); if (said) toast(said); } });
input.addControl({ codes: [NEON_KEY.CODE], press: () => { const said = flipNeon(game.inCar ? game.pcar : null); if (said) toast(said, 2.5); } });   // N: the neon off and on (#455); no touch button yet (#1844)
input.addControl({ codes: MINIMAP_ZOOM_KEYS.IN.CODES, press: () => minimapZoom.step(1) });
input.addControl({ codes: MINIMAP_ZOOM_KEYS.OUT.CODES, press: () => minimapZoom.step(-1) });   // the minimap's zoom, a step a press: + and − beside 0 and right Shift on a Swedish keyboard, and the number pad's; the + and − on its ring do the same
// H in a car: the horn, held for as long as you hold it (src/game/audio/horn-sound.ts, #130); on foot it puts away what you hold or takes out what you last put away (sim/inventory.ts handsLine), one control since a key has one. No touch button: the pad is full in a car with a limiter
const hornSound = new HornSound(sounds, groundAt, () => performance.now() / 1000);
input.addControl({ codes: [LAB_KEYS.HOLSTER.code], press: () => { if (game.inCar) { hornSound.press(game.pcar); return; } const line = handsLine(game.inventory); if (line) commands.execute(line, 'input'); else pickadoll.holsterFromKey(); }, release: () => hornSound.release() });   // on foot: put away what you hold, or take out what you last put away; before anything was, the first weapon
// a push on foot that hurts a little: an angry pedestrian's shove, Bulten's nip; false when you are up on a car or in the air
const shovedFrom = { x: 0, z: 0 };   // where a shove found you, so it pushes you into a room only through its door
function shovePlayer(dx: number, dz: number, hp: number) { if (player.floor > 0 || player.y > player.floor || places.inside) return false;
  shovedFrom.x = player.x; shovedFrom.z = player.z; player.x += dx; player.z += dz; collide(player, 0.5, undefined, shovedFrom); if (canHurt(health, hp)) shake(hp); hurtPlayer(hp); return true; }   // after the player's own wall check: this one keeps the push out of walls
// knocked flat on foot (sim/knockdown.ts), thrown (dx, dz) (m), and hurt by hp: the bass wave's burst; false when you are up on a car or in the air, as for a shove: on purpose, the wave rolls along the ground, so up on any roof it passes under you
function knockPlayer(dx: number, dz: number, hp: number) { if (player.floor > 0 || player.y > player.floor || places.inside || game.titleCardT > 0) return false;
  if (!health.god) { player.emote = null; knockDown(knockdown, player, dx, dz); } if (canHurt(health, hp)) shake(hp); hurtPlayer(hp); return true; }   // in god mode you stay on your feet
// a heavy gun's push on you (sim/body-recoil.ts, #2296): none with less motion, nor up on a car, in the air or indoors, as for a knock
function recoilBody(kick: BodyKick, yaw: number) { if (calmMotion.matches || player.floor > 0 || player.y > player.floor || places.inside) return;
  const dx = -Math.sin(yaw) * kick.shoveM, dz = Math.cos(yaw) * kick.shoveM;   // back from where you fire
  rockBody(rock, kick.leanRad); shovePlayer(dx, dz, 0); }
function hurtPlayer(n: number) { if (!canHurt(health, n)) return false; const was = health.hp;
  hud.flashHurt(n); hurt(health, n); drawHealth();
  if (was >= LOW_HP && health.hp < LOW_HP && health.hp > 0) loop.sayLater('”Ja behöver nog en korv me brö.”'); return true; }   // a hint at the kiosk; true when it took any

// ---------- the E prompt and the speed plate (src/game/prompt.ts) ----------
const prompt = new ActionPrompt({ bassBoxSeat, get remote() { return rc; }, $, game, places, wanted, interactions: actions.interactions, coarse, carName, esc, showWho });   // the E prompt draws the first offer E would run (interactions.ts, #534)
const markMeshes = new MarkMeshes({ scene, marks: [...places.marks, ...gateways.marks, ...pantmaskin.marks], groundAt, floorAt: pavilionFloorAt, paintMat, mergeGeo, lit: () => prompt.offer, viewer: () => (game.ride ?? player), calm: () => calmMotion.matches, shown: gateways.markShown, iconShown: id => id !== KIOSK_MARK || kioskFront() === KioskSide.DAY });   // the rings where E does something, lit where it would act (render/mark-meshes.ts); Gunnar's goes home with him, and the kiosk's coin goes while its front hatch is shut
// who a named character is (#1476): their wiki page in a new tab, on B beside them or the prompt's chip on touch; the game pauses as the tab hides
function showWho(who: NamedCharacter) { window.open(wikiHref(who), '_blank', 'noopener'); }
input.addControl({ codes: [SECOND_KEY.CODE], press: () => { if (prompt.who) showWho(prompt.who); else if (prompt.offersBuild) rc?.openWorkshop(); } });   // a control: not with a menu or the console open. B: who's this, or at an RC toy its build mode

// ---------- multiplayer prototype: ?lab=multiplayer shows the players of this browser's other tabs; with &net=webrtc, a friend's on another computer (src/game/net/start.ts, the design in #1457) ----------
let net: { update(): void; stepCars(at: number): void; readonly peers: number; readonly onFoot: number; isVillageCar(c: Car): boolean; toyHit(to: string, ammo: AmmoId): boolean } | null = null;
let friends: Friends | null = null;   // what the menu's Friends tab shows of the room
if (lab.on('multiplayer')) { const made = labLoad(import('./net/friends.svelte')).then(m => (friends = new m.Friends(new URLSearchParams(location.search).get(NetParam.NET))));   // the connector ?net= picks, known to the tab before the room's code has loaded
  made.then(room => settings.hold(SETTING_GROUPS.TIME, () => (room.guest ? 'In a room, the host sets the time of day.' : null))).catch(() => {});   // the room shares the host's clock: #1307
  // the Friends tab's Play online and Leave the online room (#2577): a new room over that connector, where you stand, with no ?mode= to set you up somewhere else first. Tabs is the default, so it drops ?net=
  made.then(room => { room.switchRoom = to => { const s = [[NetParam.NET, to === Connector.TABS ? null : to], [NetParam.ROOM, null], [NetParam.BUILD, null], ['at', atParam(spotNow())], ['mode', null]] as const; location.search = s.reduce((q, [k, v]) => withParam(q, k, v), location.search); }; }).catch(() => {});
  // the tab is added at once, not once the code below has loaded: ?menu=friends and a replayed Start tap can open it first; its panel fills in as it loads
  pause.addTab({ id: MenuTab.FRIENDS, title: 'Friends', icon: Users, mount: el => { Promise.all([made, import('./ui/InvitePanel.svelte')]).then(([room, m]) => { mount(m.default, { target: el, props: { friends: room } }); }).catch(err => console.warn('Lab: multiplayer tab failed', err)); } });
  const seeded = cars.filter(c => c.mode === CarMode.PARKED), seededAt = seeded.map(c => ({ x: c.x, z: c.z, h: c.h, dmg: c.dmg }));   // now, before anyone takes or pushes one: the import below comes back later
  Promise.all([made, labLoad(import('./net/start'))]).then(([room, m]) => m.startMultiplayer({ friends: room, game, player, carriedBy: () => loop.carriedBy, drawnAt: (c, out) => loop.carDrawnAt(c, out), inside: () => !!places.inside, cars, seeded, seededAt, replacementOf: c => replacedBy.get(c) ?? null, canSell: (x, z) => !!places.skrotenAt(x, z),   // the place only: each player's clock is their own until the room shares one (#1307), so the hours are the seller's to check
    remotes: { scene, groundAt, waterLevelAt, calm: calmMotion, makePerson: () => personParts('#58c4dd', '#3a3f45', null, true) }, toys: rcRoom, commands,   // the others have arms, to hold a toy's remote
    modelOf: c => vehicleVisuals.definition(meshed(c))?.id ?? null, knownPaint: (type, color) => type + color in geoCache,
    replaces: c => fleet.replaces(c), addCar: (look, x, z, h, replaceable) => { const model = vehicleDefinition(look.model)?.id; return fleet.add(carMeshes.attach(newCar(look.type, x, z, h, CarMode.IDLE, specFor(look.type, vehicleDefinition(model ?? null)), look.color, model ?? null), model), { replaceWhenGone: replaceable }); },   // only what stands in for a replaceable car is replaced when sold or pruned: one made for another player's id would grow the village, one from Skroten's lot add a car it never had
    setReplaceable: (c, replaceable) => fleet.replaceWhenGone(c, replaceable), removeCar: c => { colony.hopOffCar(meshed(c)); removeCar(c); }, rebuilt: (old, made) => { if (game.lastCar === old) game.lastCar = made; }, placeCar: c => placeCar(meshed(c)), placeAfterSteps: c => loop.placeAfterSteps(c), getOut: () => { if (!commands.execute('exit', 'input').ok) actions.getOut(); }, toast, dropToast: msg => hud.dropHeld(msg), menuTab: () => pause.tab }))   // the exit command, so its hooks run; when it refuses (too fast, a menu open, as the pause menu is whenever the tab is hidden) out all the same: someone else has the car now
    .then(started => { net = started; }).catch(err => { friends?.stop(); console.warn('Lab: multiplayer failed', err); }); }

// the player's car drives with Rapier's vehicle (src/game/rapier-drive.ts) in the shared world once that world has
// loaded; until then, and for traffic and police always, the car runs on drive() as before
// ---------- main loop (src/game/loop.ts) ----------
// pruneCars spares the village's cars in a room: they are shared, and taking one away here would park a new one only this window has (#1404)
let walkBounds: WorldBounds = BOUNDS;   // where you can walk: the world, or a track's fence in the training room (Arena.setWalkBounds)
let litDraw = () => {}; const pizzeriaLitDraw = () => pizzeriaMeshes.lit(litDraw), roomLitDraw = () => salonMeshes.lit(pizzeriaLitDraw), drawLit = () => showroom.lit(roomLitDraw);   // the frame's draw in the garage's light, or in a room's (the salon's, the pizzeria's) while the camera is in it, made once: the stand-in (lab characters) takes it every frame
const loop: GameLoop = new GameLoop({ doorstep: () => salonDoorstep(salonRoomBox, player), get remote() { return rc; }, get rideControl() { return actions.rideControl; }, throwOffRide: (dx, dz, hp) => actions.throwOffRide(dx, dz, hp), $, renderer, sizeCanvas: () => { if (adaptiveRatio) renderer.setPixelRatio(adaptiveRatio.ratio); }, drawWithoutOwn: (draw, spot) => { litDraw = draw; if (standIn) standIn.drawWithoutOwn(drawLit, spot); else drawLit(); }, scene, camera, canvas, coarse, game, view, player, pose: playerPose, crouching: () => crouchControl.held || isCrouchKept, knockdown, rock, thrown: rider, get wandArmRad() { return colony.wand?.armRad ?? null; }, get petting() { return colony.petting; }, get swing() { return melee.swing; }, get carried() { const h = game.inventory.held; return h !== null && !game.ride && heldModel(h) ? h : null; }, health, input, places, get posing() { return lookBuilder.isOpen || !!rc?.building || !!crews?.onBox; }, wanted, cars, startCam: START_CAM, barMat, barColours: [BAR_BLUE, BAR_RED], cameraRig: { update: placeCamera }, get bounds() { return walkBounds; },
  get toasting() { return hud.toasting; }, get footMoves() { return powerMoves; }, inWater, collide, groundAt: playerGroundAt, offDeck: offJetties, roofs: roofsOnFoot, dives: { tower, finished: diveFinished, landedDry: () => diveRun.landedDry(), onBoard: () => diveRun.onBoard(coarse), fellIn: () => diveRun.fellIn(coarse) }, tower: standOns, collideOnFoot: (p, r, from) => { const hit = footSolids.collide(p, r, p.y); return collide(p, r, roofs.under(groundAt(p.x, p.z) + p.y), from) || hit; }, spaceBrakes: (c, held, steer) => fleet.spaceBrakes(c, held, steer), drive: (c, thr, steer, brake, dt, canDrift) => inGarage() ? (liveRapierDrive() && holdRapierInPlace(rapierDrive!, c), drive(c, 0, 0, true, dt, canDrift)) : canDrift && !isRidden(c.T) && liveRapierDrive() && stepRapierDrive(rapierDrive!, c, thr, steer, brake, dt) ? loop.placeAfterSteps(c) : (drive(c, thr, steer, brake, dt, canDrift), canDrift && (towPull.ax || towPull.az) && tugCar(c, towPull.ax, towPull.az, dt)), updateTraffic, pruneCars: T => fleet.pruneAbandoned(T, game.lastCar, c => { colony.hopOffCar(meshed(c)); removeCar(c); }, c => c === hireJetski || !!net?.isVillageCar(c)), knockedOut: () => { if (!arena.downYou()) knockedOut(); }, stamina, drowned: () => actions.drowned(), hurtPlayer, runOver: (x, z, speedMs) => impactSound.knockDown(x, z, speedMs), shake, toast, hideTitleCard: () => hud.hideTitleCard(), releaseTitleCard: () => hud.releaseTitleCard(),
  stepDay, passPausedTime, updateTrisslott: dt => trisslott.update(dt), updatePotato: dt => hotPotato.update(dt), updateClosingTime: dt => closingTime.update(dt), updatePlaces: dt => { markMeshes.update(dt); if (!game.paused) potatoPlayers.update(dt, hotPotato); skrotenMeshes.update(dt, player, skrotenGate.closedShare); }, updateDriftFx, updateLights: () => { dark = lightLevel(dayClock, lightsMode); streetLights.update(); const hour = hourOf(dayClock); litWindows.update(dark, hour); windowSpill.update(dark, hour); signMeshes?.update(dark); stationMeshes.update(dark); }, updateVehicles: (T, dt) => { vehicleVisuals.update(T, dt); priceTags.update(); garage.settle(); garage.glide(dt); placeGarage(); garageHud.update(); }, updateSmoke, updatePuffs: dt => puffs.update(dt), updateBanknotes: dt => banknotes.update(dt), updateConfetti: dt => confetti.update(dt), updateNpcs, updateRagdolls: dt => { ragdolls.update(dt); ragdollMeshes.update(); pickadoll.update(dt); net?.update(); }, updateCats, drawCats: (dt, between) => catMeshes.update(dt, between), cats, rememberNpcs: () => npcMeshes.remember(), drawNpcs: (pose, alpha) => { batherMeshes.update(pose); npcMeshes.update(pose, alpha); }, npcs: crowd.npcs, drawCarAt: (c, at) => placeCar(meshed(c), 0, at, true),
  updateBodies: (T, dt) => { bodyMotion.update(T, dt); carMeshes.updateLamps(cars, lampsOf); carGlow.update(cars, dark, lampsOf, T); carBeams.update(cars, dark, lampsOf, T); carNeon.update(cars, dark, T, game.clockS, inGarage() ? meshed(garage.car!) : null); carHeadlight.update(game.inCar && game.pcar && !inGarage() ? meshed(game.pcar) : null, dark, game.inCar && game.pcar ? lampsOf(game.pcar) : noLamps); }, updateDaylight, drawHearts, updateHud: dt => hud.update(dt), drawMini,
  updateSign: T => { updateSign(T); coordsLine.update(); }, catRideLines: () => crashes.catRideLines(), closeMenuIfLeft: () => menuPlate.closeIfLeft(), updatePrompt: () => { gateways.update(); prompt.update(); }, drawHealth,
  waterLevelAt, get bodySizeK() { return bodySizeK(); }, perf, timeFrame: (workStart, frameMs) => { const t = performance.now(); if (game.started && !loop.capFps && !gpu.softwareGpu) adaptiveRatio?.push(frameMs, t - workStart); debugOverlay?.frame(t, t - workStart, gpu.info); }, showPaused: () => debugOverlay?.pause(gpu.info) });
const LIMITED_FPS = 30;   // what Limit to 30 fps holds the game to
loop.capFps = settings.get(SETTINGS.LIMIT_FPS) ? LIMITED_FPS : 0;
settings.watch(SETTINGS.LIMIT_FPS, on => { loop.capFps = on ? LIMITED_FPS : 0; });
loop.addStepStart(at => net?.stepCars(at));   // the cars the others drive move on the steps, before the rules: a roof you stand on carries you by where it moved
loop.addStepUpdate(dt => { const you = game.ride ?? player; youHeard.x = you.x; youHeard.z = you.z; youHeard.onFoot = game.started && !game.ride && !places.inside; youHeard.speed = player.speed; youHeard.honking = game.inCar && hornSound.isBlown; raiseYourNoises(noises, youHeard); noises.step(dt); });   // running and your horn; your shots, crashes and a lamp shot out are raised where they happen
loop.addStepUpdate(() => { const c = game.ride ?? player; if (game.started && waypoint.arrive(c.x, c.z)) toast('You have arrived.', 2.5); });   // reaching the waypoint clears it (#1236)
loop.addStepUpdate(dt => speech.step(dt), PerfSection.PEOPLE);   // a line said for its time is over
const textScale = () => settings.get(SETTINGS.TEXT_SIZE);
const pastornSpot = { get x() { return pastornTalk.pose.x; }, get z() { return pastornTalk.pose.z; }, scale: 1 };   // where Pastorn's bubble goes: over her, wherever she strolls
const speechBubbles = new SpeechBubbles({ speech, camera, stage: $('stage'), groundAt, find: sp => (sp.kind === SpeakerKind.PASTORN ? pastornSpot : crowd.byId(sp.id)), textScale });   // what people say, over their heads (#213); every speaker is someone in the crowd so far
const scaleText = () => { document.documentElement.style.setProperty('--text-scale', String(textScale())); speechBubbles.remeasure(); };   // the Accessibility settings' Text size: on the page's root, so the rest of the HUD can follow it (#343)
scaleText(); settings.watch(SETTINGS.TEXT_SIZE, scaleText);
loop.addOverlayUpdate(() => speechBubbles.update());
// a newer deploy took away a file the page asked for, and the page is about to reload (site/src/routes/(play)/+layout.svelte): with a run on, a toast says so first (#2350)
const RELOAD_NOTICE_S = 5;
let reloadInS = 0;   // counted on the game's steps: an open menu covers the toast, so it holds both
addEventListener(STALE_DEPLOY_EVENT, e => { if (!game.started) return; e.preventDefault(); toast(`The game has been updated. It starts over in ${RELOAD_NOTICE_S} seconds.`, RELOAD_NOTICE_S); reloadInS = RELOAD_NOTICE_S; });
loop.addStepUpdate(dt => { if (reloadInS > 0 && (reloadInS -= dt) <= 0) location.reload(); });
// the cargo moped stays on drive() too: Rapier's four wheels don't fit its three.
// the bike stays on drive() (twoWheel): on its 0.5 m track Rapier's four wheels roll it over far below its grip, and its hop is drive()'s
loop.addStepUpdate(() => { const d = liveRapierDrive(); if (d) try { d.hold(); } catch (err) { dropRapierDrive(err); } });   // the Rapier car left standing keeps its wheels under it: before the Rapier world's own step, which joins the loop once Rapier has loaded
loop.addStepUpdate(onlookers.update);   // after the crowd's own step, so a stare holds from this step on
loop.addStepUpdate(dt => skrotenGate.update(dt));   // the gate is a barrier the steps collide with, so it slides with them, not with the frames
loop.addStepUpdate(dt => { skrotenMeshes.rememberOwner(); if (game.started) yardOwner.update(dt); });   // remembered first, as Bulten is below
loop.addFrameUpdate(skrotenMeshes.drawOwner);
loop.addStepUpdate(dt => { gunnarMeshes.remember(); if (game.started) gillet.update(dt); });   // Galne Gunnar, as Pelle: remembered first
loop.addFrameUpdate(gunnarMeshes.draw);
loop.addStepUpdate(dt => { talks.update(); pastornMeshes.remember(); if (game.started) pastornTalk.update(dt); });   // Pastorn's stroll, remembered first as Gunnar is
loop.addFrameUpdate(pastornMeshes.draw);
loop.addFrameUpdate(() => handsPlate.update());
const STAMINA_BLUE = '#7cc6e8';   // lake water, well over 3:1 on the HUD's dark plate
const staminaMeter = new MoveMeter(document, $('hp'), 'Stamina', STAMINA_BLUE);   // under the hearts while it isn't full (#92): swimming, and as it fills back up
loop.addFrameUpdate(() => { const share = staminaShare(stamina); staminaMeter.show(share, false, share <= SPENT_SHARE); });
loop.addFrameUpdate(() => pickupProps.draw(ownsItem));
// pant (above): walking over a can bags it, the machine takes your cans one at a time, and both are drawn as they are
const canWalkOver = () => !game.ride && !places.inside && !isDown(knockdown) && !rider.down;   // who takes what they walk over, a can or a drop: on your feet, outdoors, out of a car
loop.addStepUpdate(() => { keepDay(canField, canDayOf(dayClock.real)); if (!game.started || !canWalkOver()) return; const { result, spot } = pickUpCan(canField, items, game.inventory, player.x, player.z, player.y); if (result === CanPickup.TAKEN) { toast(PANT_LINES.picked(countOf(game.inventory, TOMBURK.id)), 1.5); inventoryChanged(TOMBURK.id); } else if (result === CanPickup.FULL && spot !== canFullAt) toast(PANT_LINES.full[spot % PANT_LINES.full.length]!, 2.5); canFullAt = result === CanPickup.FULL ? spot : -1; });
loop.addStepUpdate(dt => pantmaskin.step(dt));
loop.addStepUpdate(() => salon?.step(player.x, player.z));   // moved off the barber chair (a respawn, Gripen!): up, and the builder closed
loop.addStepUpdate(dt => { salonDoor.update(dt); pizzeriaDoor.update(dt); });   // the salon's and the pizzeria's doors are barriers the steps collide with, so they swing with them, as Skroten's gate slides
loop.addFrameUpdate(() => pantFace.show(pantmaskin.screen));
loop.addOverlayUpdate(() => canProps.draw(canField, loop.drawnS, camera.quaternion), PerfSection.OTHER);   // after the camera has moved: each glimmer faces this frame's view
// ---------- drops: what someone you knock out leaves, floating in its glow until you walk over it, and the ostkaka set out in the village (src/game/drops.ts, sim/drops.ts, render/drop-props.ts) ----------
const drops = new Drops({ health, drawHealth, wallet, toast, groundAt, player, get feetY() { return groundAt(player.x, player.z) + player.y; }, get canTake() { return canWalkOver(); }, heartBack: () => arena.heartBack(), yourGunKey: w => ownsItem(w) ? gunKeyOf(w, pickadoll.buildOf(w as WeaponId)) : null, gunOf: n => arena.gunOf(n), giveWeapon: id => { give(items, game.inventory, id); inventoryChanged(id); }, yourBuild: w => pickadoll.buildOf(w as WeaponId), fitGun: (w, build) => pickadoll.fit(w as WeaponId, build), isOnLoan: w => pickadoll.isOnLoan(w), keepLoaned: w => { pickadoll.keepLoaned(w); inventoryChanged(w); }, roomForOstkaka: () => roomFor(items, game.inventory, OSTKAKA.id) > 0, takeOstkaka() { if (!take(game.inventory, OSTKAKA.id)) return false; inventoryChanged(OSTKAKA.id); return true; }, bagOstkaka: () => { give(items, game.inventory, OSTKAKA.id); inventoryChanged(OSTKAKA.id); }, owns: ownsItem, bagLost: id => { give(items, game.inventory, id); inventoryChanged(id); }, nameOf: itemName, get weaponIds() { return Object.values(WeaponId).filter(w => !!items.get(w)); } });   // only weapons you can have drop: another character's own takes one's place. One with no model floats as a placeholder crate (render/drop-props.ts)
actions.interactions.add(drops.swapInteraction);   // E at another build of a gun you own: swap it for yours (swap-gun), which lies there in its place
drops.registerCommands(commands);   // drop ostkaka|money [kr]|<weapon>, in dev mode; swap-gun and eat-ostkaka
input.addControl({ codes: [EAT_KEY.CODE], press: () => { const o = commands.execute(EAT_COMMAND, 'input'); if (!o.ok) toast(o.text, 2); } });   // Y: an ostkaka from your bag (#2819); no touch button, the Bag plate's screen does it there
const dropProps = new DropProps({ scene, doc: document, eye: camera.position, calm: () => calmMotion.matches, missingModel: DEV ? item => console.warn(`Drops: no model for ${item}, drawn as the placeholder crate`) : null }), dropLists = [drops.list, drops.placed];
loop.addStepUpdate(dt => drops.step(dt));
const ostkakaOnMap: { x: number; z: number }[] = [];   // the minimap's ostkaka marks: refilled each frame, never made again
function lyingOstkaka() { ostkakaOnMap.length = 0; for (const list of dropLists) for (const d of list) if (d.item === OSTKAKA.id) ostkakaOnMap.push(d); return ostkakaOnMap; }   // set out in the village or dropped, still lying; the HUD reads it as it draws, after this has run
loop.addOverlayUpdate(() => dropProps.draw(dropLists, loop.drawnS), PerfSection.OTHER);   // after the camera has moved: each halo stands behind its drop from this frame's view
loop.addFrameUpdate(() => weaponTable.draw(offTable, player.x, player.z));
loop.addStepUpdate(dt => { yardDogMesh.remember(); if (game.started) yardDog.update(dt); });   // remembered first, so he is drawn between where the step starts and leaves him
loop.addFrameUpdate(yardDogMesh.draw);
const wandGround = { groundAt, inWater, deckAt: (x: number, z: number) => bridges.deckAt(x, z) };   // what the wand's string lies on, a bridge's deck or the water under it
const catWandMeshes = new CatWandMeshes(scene, player.mesh.hands?.[1] ?? player.mesh, WAND_STRING_POINTS);   // the wand in your hand while you play with your cat (#1892)
loop.addFrameUpdate(alpha => catWandMeshes.draw(colony.wand, alpha, wandGround, groundAt(player.x, player.z), loop.playerGroundY));
loop.addStepUpdate(dt => { mooseMesh.remember(); if (game.started) moose.update(game.ride ?? player, dt); });   // remembered first, so they are drawn between where the step starts and leaves them
loop.addFrameUpdate(mooseMesh.draw);
let bikeDrawnS = 0;   // the bike flies by the game's drawn time, so it stops in the air while paused
loop.addFrameUpdate(() => { const now = loop.drawnS, dt = clamp(now - bikeDrawnS, 0, 0.1); bikeDrawnS = now; bikeRider.frame(dt, loop.cameraTarget); }, PerfSection.CAR_MESHES);
let entryDrawnS = 0;   // the climb into a car, by the drawn time as the bike's, so it holds while paused
loop.addFrameUpdate(() => { const now = loop.drawnS, dt = clamp(now - entryDrawnS, 0, 0.1); entryDrawnS = now; carEntry.frame(dt); }, PerfSection.CAR_MESHES);
// ?menu=settings opens the menu on that tab once Start is pressed (#1471), for links, screenshots and the smoke tests
const menuAtStart = new URLSearchParams(location.search).get('menu');
function startGame(e: MouseEvent) { buildPlots(); buildGardens(); loop.startGame(e); filmGrain.start(); loadingView.started(); if (isMenuTab(menuAtStart)) pause.open(false, menuAtStart); }
$('go').removeEventListener('click', keepStartTap);   // the rest of the setup runs in this same task, so no tap falls between
$('go').addEventListener('click', startGame);
$('go').addEventListener('click', runLinkLines);   // after Start, so a line such as enter meets a started game
commands.use((_call, next) => { try { return next(); } finally { loop.redraw(); } });   // a command run while paused shows what it changed (time, go, car, tp, …)
// ---------- capture hook: with ?capture, the game's internals for the teaser and poster rig (src/game/capture-hook.ts, tools/trailer) ----------
// before the first frame, so the rig's camera is in place for it
installCaptureHook({ THREE, renderer, camera, game, view, player, cameraTarget: () => loop.cameraTarget, cars, keys: input.keys, joy: input.joy, D, R, nodes: roads.junctions, nodeKey, driveable: roads.driveable, hAt,
  action, addCar, removeCar, placeCar, carGeo, sun, SUN_DIR, wanted, places, wallet, TRISS_KR, vehicleVisuals: { state: (c: Car) => vehicleVisuals.state(meshed(c)) },
  commands, crowd, get rapier() { return rapierLab; }, colony, treeSpots: allTreeSpots, moose, owner: yardOwner.owner,
  followCamera: () => { houses.frames?.update(camera.position.x, camera.position.z); gardens.draw?.update(camera.position.x, camera.position.z); } }, location.search);
// ---------- film grade: ?grade=chrome|negative|gold|portrait colours the finished picture like a film stock (#140, src/game/render/film-grade.ts); without it nothing is made and the frame is drawn as ever ----------
const filmLook = filmLookOf(dayQs.get('grade'));
const filmGrade = filmLook ? new FilmGrade(gpu.renderer, filmLook, { softwareGpu: gpu.softwareGpu, backend: gpu.backend, startRatio: drawPixelRatio }) : null;
// the world is drawn cel-shaded (#206), from the first frame, unless the player turned it off; outlines switch live
if (celShaded) {
  // the ink in one pass over the screen (ink-pass.ts, #1027)
  const makeInk: MakeScreenInk = (s, c) => screenInk(gpu.renderer, s, c, { coarse, mapping: gpu.mapping, overlays: sunStreaks ? [sunStreaks.quad] : [], grade: filmGrade?.grade, softwareGpu: gpu.softwareGpu, backend: gpu.backend, startRatio: drawPixelRatio });
  const toonStyle = new ToonStyle(filmGrade ?? renderer, { coarse, screenInk: makeInk, lap: section => loop.lap(section) });
  toonStyle.ink = settings.get(SETTINGS.OUTLINES);
  settings.watch(SETTINGS.OUTLINES, on => { toonStyle.ink = on; loop.redraw(); });   // switched in the pause menu: show it there
  loop.drawThrough(toonStyle);
} else if (filmGrade) loop.drawUnstyledThrough(filmGrade);
// a Rapier world beside the game's own collisions, where a car knocks mailboxes and bins over and shots find what they hit (#54, #751, src/game/rapier-lab.ts).
// It is fetched once the page has loaded (1.65 MB compressed), so it doesn't compete with what the game needs to start, and
// a failure only warns: the game plays on with its own collisions
let rapierLab: RapierLabState | null = null;
loop.addStepUpdate(() => { const w = rapierLab?.world; if (rapierWallsStale && w) rapierSafely(() => { rapierWallsStale = false; w.replaceWalls({ b: shownHouses.buildings }, rapierPassable()); }); });   // the builder's houses (buildingsChanged): before the world's own step, which joins the loop once Rapier has loaded
// the fences' panels join it once they're built, after the first frame (#634)
// a fence that failed to build leaves Rapier with no panels, not off for everyone
const NO_FENCES: Pick<PlotBoundaries, 'panels' | 'detach' | 'reattach'> = { panels: [], detach: () => null, reattach: () => false };
// build mode rebuilds the furniture draw on each edit, so Rapier asks for the current one each time
// the jetties' planks are boxes in Rapier's world, with real edges, over the lake bed its car's ground has under them (#2602)
const rapierJetties = { deckAt: (x: number, z: number) => jetties.deckAt(x, z), boxes: () => [...jetties.boxes(), ...tower.boxes()] };   // and the diving tower's legs, boxes beside them that its cars meet (#2603)
const ROOM_EDGE_M = 1e-6; // m: how far past a room's walls a furniture corner still stands on its floor
const solidStoodUp = ({ p, heightM }: StandingSolid) => ({ p, topY: p.flatMap((x, i) => (i % 2 ? [] : [(roomAt(rooms, x, p[i + 1], undefined, ROOM_EDGE_M)?.floorY ?? hAt(x, p[i + 1])) + heightM])) });   // a solid's outline, stood up to its height over the ground, or over a room's floor, which can stand well over the ground on a slope; a corner against a wall lies on the room's edge, so it's looked up a hair out
const startRapier = () => loader.track(LoadPartId.COLLISION, COLLISION_PART, simulated(loadingSimulation.physics).then(() => fencesBuilt.catch(() => NO_FENCES)).then(fences => startRapierLab({ scene, data: D, heightfield, groundAt, inWater: waterUnderJetties.inWater.bind(waterUnderJetties), railings: bridges.railingWalls(), decks: bridges, jetties: rapierJetties, placements: furniture.layout.placements, furniture: { detach: (...a) => furniture.draw.detach(...a), reattach: (...a) => furniture.draw.reattach(...a) }, fences, sightWalls: plots.runs.filter(r => r.kind === BoundaryKind.HEDGE), yard: { passable: yard.passable, solids: [...yard.solids, ...petrolStations.flatMap(st => st.solids).map(solidStoodUp), ...roomFurniture.map(solidStoodUp)] }, drivenSolids: standingSolids.map(solidStoodUp),
  cars, people: crowd.npcs, player, riding: () => !!game.ride, playerCar: () => game.pcar, solidPeople: [{ at: () => yardOwner.body, r: OWNER_R_M }, { at: () => gillet.body, r: GILLET_HOST_R_M }, { at: () => pastornTalk.pose, r: PASTORN_BODY_R_M }], addStepUpdate: (update, section) => loop.addStepUpdate(update, section), addFrameUpdate: (update, section) => loop.addFrameUpdate(update, section), knockDown: (id, down) => streetLamps.knockDown(id, down), knockedOver: (what, x, z) => impactSound.propDown(what, x, z), cottageDoor: () => gillet.host.door,
  fenceDown: (k, down) => { if (down) boundaryIndex?.knockOff(k, fences.panels[k]); else boundaryIndex?.putBack(k); } })), COLLISION_FAILED).then(s => {
  rapierLab = s;
  whenIdle(() => { try { s.world?.prepareSight(); } catch (err) { console.warn('Sight world failed', err); } });   // the witnesses and the police (heist) see you: what only sight meets is built now, not in the step of the first crime or chase
  for (const p of rangeSolids()) buildings.addSolid(p);   // the shooting range's pavilion walls, bench, cottage and the rest, once they are drawn (src/game/sim/shooting-range.ts)
  // the player's car drives in this same world: chained off its readiness; if it failed, the car stays on drive()
  loadRapier()   // the Rapier the shared world loaded, not a second copy
    .then(({ R }) => {
      const host = rapierLab?.world;
      if (host) rapierDrive = makeRapierDrive(R, host, { heightAt: (x, z) => groundAt(x, z) - (inWater(x, z) ? WET_SINK_M : 0), bounds: BOUNDS, surfaceAt: (x, z) => surfaceUnder(x, z), onTrack: (x, z) => raceTrack.onTrack(x, z), onRoad: (x, z) => roads.nearestRoad(x, z).d < ON_ROAD_M, inWater, boundariesTouching: (x, z, r) => boundaryIndex?.touching(x, z, r) ?? 0, get trunks() { return treeTrunks; }, gate: skrotenGate, crash: (c, hit, impact, at) => { const o = cars.find(o => o === hit) ?? null; crashCar(c, o, impact, at); if (DEV) console.info(`Rapier car hit ${rapierDrive?.touched.join(', ') || 'nothing it touches'} at ${impact.toFixed(1)} m/s: ?at=${at.x.toFixed(1)},${at.z.toFixed(1)}`); }, rammed: (c, other) => { if ('mode' in other && other.mode === CarMode.POLICE) rammedPolice(c); } });   // the tyres grip on what is laid under them, paving or a car park, as the tyre sound hears it, not grass off every carriageway
      // after the shared world's own step update, which joined the loop before this: the car takes the body's new pose in the same step
      loop.addStepUpdate(() => { const d = liveRapierDrive(); if (d) try { d.readBack(); d.remember(); } catch (err) { dropRapierDrive(err); } });
    })
    .catch(err => console.warn('Rapier driving failed', err));
}).catch(err => console.warn('Rapier failed', err));
if (document.readyState === 'complete') startRapier(); else addEventListener('load', startRapier, { once: true });
// the weapons, and three answers to what a hit does (#17: src/game/pickadoll.ts). You own none at the start but a character's
// own; the dev console's `give <weapon>` gives one. Stepped after the crowd, above
// a round at the range by Stockarydsvägen, shot with the table's gun in your hands or the pickadoll it lends you (#545, #2303: src/game/shooting-gallery.ts): `gallery`, or E at its firing line
const RANGE_MUSIC_OWNER = 'range';   // who holds the music slot through a round
// as Kaparen, his Tysta Tora takes the Älgstudsare's place, and leaves his back while it's in his hand (#1484), and his
// boarding hook Entrahaken the minigun's (#1494): his own, so his from the start
const ownRifle = kaparen && { weapon: WeaponId.TYSTA_TORA, replaces: WeaponId.ALGSTUDSARE, look: { model: tystaToraInHand(true), hold: GunHold.STOCK } };
// every other weapon with a drafted model is drawn with it (#1105: src/game/render/gun-models.ts), the rest as the box
const gunsInHand = new GunsInHand(true);
const GUN_BUILD_WAIT_MS = 1000;   // the longest a gun's build waits for an idle moment
// their models are built ahead, one in each idle moment once the page has loaded, so taking one out doesn't stop a frame
const whenIdle = (next: () => void) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(next, { timeout: GUN_BUILD_WAIT_MS }); else setTimeout(next, GUN_BUILD_WAIT_MS); };   // Safari has no idle callback: a gun every second, while the Start menu is up
if (document.readyState === 'complete') buildGunsAhead(whenIdle); else addEventListener('load', () => buildGunsAhead(whenIdle), { once: true });
const weaponIcons = new WeaponIcons(whenIdle, DEV);   // each weapon's picture on the weapon plate and in the wheel, a gun per idle moment as the weapons ask for them
// in first person your body is hidden, and the gun in your hand is drawn before your eyes instead (render/gun-view.ts):
// its model, the box for a weapon with none, and Kaparen's own Tysta Tora. None casts a shadow: your body's gun does
const fpGuns = new GunsInHand(false), fpBoxes = new GunBoxes(), fpRifle = ownRifle && tystaToraInView();
const gunView: GunView = new GunView(scene, w => (ownRifle && fpRifle && w === ownRifle.weapon ? fpRifle : (fpGuns.look(w, pickadoll.buildOf(w)) ?? fpBoxes.look(w))), w => pickadoll.rowOf(w));   // the gun as you built it, fitted to the walls at its own kick (the gun bench): asked on a change of weapon, or after GunView.refresh
let gunInHand: WeaponId | null = null;   // the weapon out in your hand, as the weapons last asked for its look
const gunLook = (weapon: WeaponId | null, build?: GunBuild) => { gunInHand = weapon; if (ownRifle) { const held = weapon === ownRifle.weapon; ownRifle.look.model.visible = held; if (kaparen) kaparen.backRifle.visible = !held; if (held) return ownRifle.look; } return weapon ? gunsInHand.look(weapon, build) : null; };
// ---------- bus shelters' glass (#3057) ----------
// each shelter's back and ends are panes that your car, shots and swings break one at a time: gone in a burst of shards
// and a crash of glass, and back on a knocked prop's clock, once due, out of the player's sight and with no car in the shelter, even those your car broke. The record is sim/breakables.ts; the frame and roof stay standing
const breakables = new Breakables(), glassShards = new GlassShards(scene, groundAt);
const glass = new Glass({ breakables, nowS: () => game.clockS, groundAt, knockedPose: (id, out) => !!rapierLab?.furnitureKnocked(id, out), broke: (pane, at) => { furniture.draw.setPaneBroken(pane.placementId, pane.k, true); glassShards.burst(pane, at); }, mended: pane => { furniture.draw.setPaneBroken(pane.placementId, pane.k, false); glassShards.mend(pane.id); }, sounded: (x, y, z, hardness) => impactSound.paneBroke(x, y, z, hardness), vandalised: at => { const w = witnessesSee(); if (at) w?.deedAt(DeedKind.VANDALISM, at.x, at.z); else w?.deed(DeedKind.VANDALISM); }, cars: () => cars }, panesOf(furniture.layout.placements, groundAt));
loop.addStepUpdate(dt => { glass.step(game.pcar ?? player); const c = game.inCar ? game.pcar : null; if (c && !c.T.toy) glass.drive(c, dt); glassShards.update(dt); });   // before Rapier's own step, which joins the loop once loaded: the pane breaks as the car meets the frame. The shards fly on the steps too, in game time
// ---------- melee (#2185) ----------
// with nothing in your hands Fire shoves and Aim kicks (#616), with the shovel Fire swings it (#341); the weapons hand
// the presses over, and the swing runs on the crowd's steps (updateNpcs)
const melee = new Melee({ player, groundAt, collide: (o, r) => collide(o, r, roofs.under(groundAt(player.x, player.z) + player.y)), inventory: game.inventory, crowd, ragdolls, stagger: (n, dx, dz) => pickadoll.stagger(n, dx, dz), get isDown() { return isDown(knockdown) || rider.down; }, holdPicture: s => loop.holdPicture(s), thud: (x, z, v) => impactSound.knockDown(x, z, v), glass });

// toyShotHits: your RC plane's shot through another player's plane (lab multiplayer): counted, and their total rides your snapshots (net/toy-fights.ts); not once your own is shot down
// the weapons' sounds (src/game/audio/weapon-sound.ts); an RC helicopter's missiles' motors are let go under the pause menu, where nothing steps them
const weaponSound = new WeaponSound(sounds, () => sounds.ears.position);
loop.addFrameUpdate(() => weaponSound.hold(game.paused), PerfSection.AUDIO);   // only the RC helicopter's missiles burn
const bodySizeK = () => (lillebrorBody ? (lillebror?.sizeK ?? 1) : 1);   // your body's size beside a grown-up's, for your shots and the arena's bots
const shootingIsCrime = () => { const o = game.ride ?? player; return offRange(o.x, o.z) && !arena.on; };   // a shot from the range's firing line, or in the arena, isn't a crime: shooting is what they are for
const pickadoll: Pickadoll = new Pickadoll({ get steeringToy() { return !!rc?.steering; }, get handsBusy() { return !!player.swimming || !!loop.climbing || loop.isDiving; }, get onHandlebar() { return !!crews?.onBox; }, switchOnHandlebar: () => bassBoxSeat.switchMode(), get knockedDown() { return isDown(knockdown) || rider.down; }, recoilBody, get toyGunsInHand() { return !!rc?.gunsInHand; }, toyShotHits: (a, b, ammo) => { const id = net && rcOthers?.planeHit(a, b); if (!id || !net?.toyHit(id, ammo)) return false; rcHitTick?.(ammo, b); return true; }, tow: (ax, az) => { towPull.ax = ax; towPull.az = az; rapierDrive?.pullBy(ax, az); }, ownWeapons: ownRifle ? [ownRifle, { weapon: WeaponId.ENTRAHAKEN, replaces: WeaponId.MINIGUN }] : undefined, gunLook, pictures: weaponIcons, get bodySizeK() { return bodySizeK(); }, input, commands, items, inventory: game.inventory, itemsChanged: id => inventoryChanged(id), canvas, $, coarse, game, view, calmMotion, hurtPlayer, shake, holdPicture: s => loop.holdPicture(s), firstPerson, firstPersonMuzzle: (aheadM, out) => gunView.muzzleAt(aheadM, out), eye: camera.position, get god() { return health.god; }, now: () => loop.drawnS, player, get bodyY() { return loop.playerGroundY + cameraRig.lift; }, get feet() { return loop.drawnFeet; }, world: { groundAt, collide }, waterLevelAt, crowd, meshOf: n => npcMeshes.meshOf(n), lyingPartNear: (n, x, y, z, out) => ragdollMeshes.partNear(n, x, y, z, out), cars, ragdolls, placeCar, rnd: makeRnd(1717), toast,
  fx: new ShotFx({ scene, camera, coarse, groundAt, rnd: makeRnd(1718), calmMotion, jolt: cameraRig.jolt, viewScale: () => gunView.scale, viewHeightPx: () => canvas.height }), get menuOpen() { return panels.screenOpen; }, get consoleOpen() { return panels.isOpen(PanelId.CONSOLE); }, get inside() { return !!places.inside; }, get physics() { return rapierLab?.world ?? null; }, targetMesh: i => rapierLab?.targetMesh(i) ?? null, blockMesh: h => arenaObstacleMeshes.meshOf(arena.obstacleOfBlock(h)), sounds: weaponSound, noises, shootingIsCrime, shotFired: loud => { if (shootingIsCrime() && !sniper.on) witnessesSee()?.deed(DeedKind.SHOT, loud); }, blastWentOff: (x, z, thrownAgoS) => witnessesSee()?.blast(x, z, thrownAgoS), shotPerson: (n, isCrime, isBlast) => { if (isCrime) witnessesSee()?.victim(n, isBlast); else witnessLab?.shotHit(n); },   // the blast and the hit come with whether the shot was a crime where it was fired or thrown (shootingIsCrime)
  landed: (x, y, z, kind) => heist?.shotLanded(x, y, z, kind),   // with ?lab=heist too, a shot at a street lamp's head breaks it
  shotCar: c => { crews?.provoke(c); sniper.carShot(c); }, get melee() { return melee; }, glass, propPlacementId: i => rapierLab?.propPlacementId(i) ?? null,   // with ?lab=crews, a shot at EPA-gänget's car turns them on you
  hitTarget: (i, x, y, z, weaponIndex): boolean => gallery.hit(i, x, y, z, weaponIndex) });
// the gun bench in the range's pavilion (#511): E at its vise puts the gun in your hand there to take apart and build again, and Prova gives it back built so (src/game/gun-bench-stand.ts, the rules in gun-bench.ts, the drawing in render/gun-bench.ts)
const gunBench: GunBenchStand = new GunBenchStand({ stage: $('stage'), canvas, body: document.body, panels, commands, game, player, offFirst: () => actions.offFirst, standAt: (x, z, h) => { standAt(player, x, z); player.speed = 0; player.h = view.camYaw = h; }, stars: () => wanted.stars, weapons: pickadoll, view3d: new GunBenchView(scene, groundAt(GUN_BENCH.x, GUN_BENCH.z), () => calmMotion.matches, () => dark), refitted: () => gunView.refresh(), toast, now: () => performance.now() / 1000 });   // the parts' slides on the page's clock: the game's may stand still behind the screen
inventoryScreen.refresh();   // a character's own weapons are in the inventory now: the Bag plate shows them from the start
const gallery = new ShootingGallery({ $, game, player, get stars() { return wanted.stars; }, toast, range: () => rapierLab, weapons: { lend: () => pickadoll.lend(), giveBack: () => pickadoll.giveBack(), borrow: (weapon): boolean => pickadoll.borrow(weapon), putBack: () => pickadoll.putBack(), held: () => game.inventory.held }, practiceEnded: () => { if (gateways.on === GatewayId.SKJUTBANAN) gateways.end(); }, records, rnd: makeRnd(5451), camera, chime: () => sounds.play(SOUND.RANGE_HIT),   // rnd: the end lines' own stream
  music: { play: () => music.play(PIECE.RANGE_SCHOTTIS, RANGE_MUSIC_OWNER), stop: () => music.stop(RANGE_MUSIC_OWNER), hurry: () => music.setTempo(RANGE_HURRY_BPM), sting: name => music.sting(PIECE.RANGE_SCHOTTIS, name) } });
gallery.registerCommands(commands);
loop.addStepUpdate(dt => gallery.update(dt));
loop.addFrameUpdate(() => gallery.draw());
// ---------- the arena: north-west of the range, the village switched off around it, and Halmgubben, the first fighter, to shoot until he's utslagen (src/game/arena.ts, sim/fighter.ts, render/fighter-marks.ts) ----------
function arenaCanLend(item: string): boolean { return item === SHOVEL.id || pickadoll.canBorrow(item); }   // what the arena's rack lends: the shovel, and not another character's own gun in its place
const arena = new Arena({ commands, get sniperOn(): boolean { return sniper.on; }, clearDrops: () => drops.clear(), crowd, player, game, cars, removeCar: c => { colony.hopOffCar(meshed(c)); removeCar(c); }, spawnTraffic: () => spawnTraffic(player), wanted, toast, get bodySizeK() { return bodySizeK(); }, inRoom: lab.on('multiplayer'), groundAt, get physics() { return rapierLab?.world ?? null; }, health, drawHealth, knockdown, fireAtYou: (shot, seed, hurtHp) => pickadoll.fireAtYou(shot, seed, hurtHp), aimed: at => sounds.play(SOUND.BOT_AIM, {}, at),
  standAt: (x, z, h) => gatewayStandAt(x, z, h), layDown: (n, dx, dz) => ragdolls.layDown(n, dx, dz), setWalkBounds: b => { walkBounds = b ?? BOUNDS; }, anyPanelOpen: () => panels.anyOpen, weapons: { lendKit: (kit, out, isFresh) => { if (gallery.practising) commands.execute('practice off', 'input'); gallery.stopRound(); pickadoll.lendKit(kit, out, isFresh); }, returnKit: () => pickadoll.returnKit(), canLend: arenaCanLend, rowOf: item => pickadoll.rowOf(item), has: ownsItem, lent: (item): boolean => pickadoll.hasOnLoan(item) }, ended: wasAsked => { if (gateways.on && ARENA_GATEWAYS.includes(gateways.on)) { if (wasAsked) gateways.seeOut(); else gateways.end(); } }, openSetup: (setup, values) => modeSetup.open(setup, values) });
loop.addStepUpdate(dt => arena.step(dt), PerfSection.PEOPLE);
const fighterMarks = new FighterMarks({ scene, crowd, groundAt, headOf: (n, out) => ragdolls.headOf(n, out) });
loop.addFrameUpdate(() => fighterMarks.update(loop.drawnS), PerfSection.EFFECTS);
// brackets round what a homing shot fired now would lock onto: the Guldärtpuffran's peas, an RC helicopter's homing missiles (#2390)
const homingLock = new HomingLock(scene, camera, () => renderer.getSize(_viewSize).y, () => calmMotion.matches), toyLockNow: LockTarget = { x: 0, y: 0, z: 0, upM: 0, kind: LockKind.BODY, target: null };
let lockDrawnS = loop.drawnS;   // the game's drawn clock, which stands still while paused, as the fighter marks read it
loop.addFrameUpdate(() => { const dt = Math.min(0.1, Math.max(0, loop.drawnS - lockDrawnS)); lockDrawnS = loop.drawnS; homingLock.update(pickadoll.homingLock ?? (toyLock?.(toyLockNow) ? toyLockNow : null), dt); }, PerfSection.EFFECTS);
buildings.addBarrier(arena.obstacles);   // the arena's bales and walls stop you, the crowd, cars and the shots' probes, as a house does
buildings.addBarrier(arena.fixtures);   // and its rack
const arenaObstacleMeshes = new ArenaObstacleMeshes({ scene, obstacles: arena.obstacles, groundAt });
const arenaRack = new ArenaRack({ scene, rack: ARENA_RACK, groundAt, guns: new GunsInHand(true), off: item => ownsItem(item) || !arenaCanLend(item) });   // the gun club's rack behind the start, to pick your arsenal from: what it can't lend you doesn't lie there
const roomRack = new ArenaRack({ scene, rack: ROOM_RACK, groundAt, guns: new GunsInHand(true), off: item => ownsItem(item) || !arenaCanLend(item) });   // the same rack behind a track's start in the training room
loop.addFrameUpdate(() => { arenaRack.draw(arena.on && !arena.inTrainingRoom, player.x, player.z); roomRack.draw(arena.inTrainingRoom, player.x, player.z); }, PerfSection.EFFECTS);
// the training room out past the village, while a track is laid in it: its floor and the track's marks; the minimap and the street sign, which show the village, hidden there
const trainingRoom = new TrainingRoom({ scene, maxAnisotropy }), miniMap = $('mini-frame'), streetSign = $('sign');   // the minimap's frame: the map and the buttons on its ring
loop.addFrameUpdate(() => { trainingRoom.update(arena.roomView); const shown = arena.inTrainingRoom ? 'hidden' : ''; if (miniMap.style.visibility !== shown) { miniMap.style.visibility = streetSign.style.visibility = shown; if (shown) minimapLayersMenu.close(FocusTo.GAME); } }, PerfSection.EFFECTS);   // the training room has no map: its layers list closes with it
const arenaGuns = new ArenaGuns({ bots: () => arena.holdings, meshOf: n => npcMeshes.meshOf(n) });   // each Halmgubbe who shoots holds his gun, and brings it up to fire
loop.addFrameUpdate(() => arenaGuns.update(), PerfSection.PEOPLE);
// at the rack before a round runs: E takes the item in reach into your arsenal, or puts back the one lent from that place; built once, as the prompt asks every frame
const rackName = (item: string) => (item === SHOVEL.id ? itemName(item).toLowerCase() : itemName(item));   // the guns by their names, the shovel as a thing
const rackOffers = new Map(ARENA_RACK.map(p => [p.item, { take: { label: 'Take the ' + rackName(p.item), run: `arena take ${p.item}` }, put: { label: 'Put back the ' + rackName(p.item), run: `arena put ${p.item}` } }]));
actions.interactions.add({ rank: INTERACTION_RANK.ARENA_RACK, reaches: true, offer: () => { if (game.ride) return null; const at = arena.rackPlaceNear(player.x, player.z), o = at && rackOffers.get(at.item); return o ? (at.isLent ? o.put : o.take) : null; } });
const arenaPlate = new ArenaPlate({ plate: $('arena'), arena });   // the challenge round's clock and who is still up, in the top-right column
// ---------- prickskytt: the gun club's marksman exercise, you up the church tower's scaffold and the Halmgubbar a party at the inn below (src/game/sniper.ts, sim/sniper-mission.ts) ----------
let sniperViewer: Npc | null = null;
const sniperLine = physicsClearLine(() => rapierLab?.world ?? null, () => (game.inCar ? game.pcar : null), () => senseDebug.rayLog, seeThrough, () => sniperViewer);   // a funktionär's line of sight, from his own eyes past his own body, as the witnesses'
const sniper = new Sniper({ commands, crowd, you: youAsSeen, groundAt, get onPerch() { return scaffold.topAt(player.x, player.z) > -Infinity && Math.abs(groundAt(player.x, player.z) + player.y - scaffold.floorY) < 0.5; }, standOnPerch: (x, z, h) => { gatewayStandAt(x, z, h); player.y = player.floor = scaffold.floorY - groundAt(x, z); cameraRig.cutRise(); }, noises, clearLineFrom: n => { sniperViewer = n; return sniperLine; }, lightAt: (x, z) => lightAt(x, z, streetLamps), game, cars, removeCar: c => { colony.hopOffCar(meshed(c)); removeCar(c); }, addCar: (x, z, h, colour) => addCar('volvo', x, z, h, CarMode.CREW, 'volvo240', colour), placeCar: c => loop.placeAfterSteps(c), spawnTraffic: () => spawnTraffic(player), wanted, toast, inRoom: lab.on('multiplayer'), get arenaOn() { return arena.on; }, firstPerson: { get chosen() { return firstPerson.chosen; }, choose: on => { commands.execute(on ? 'first-person on' : 'first-person off', 'input'); } }, openSetup: (setup, values) => modeSetup.open(setup, values), anyPanelOpen: () => panels.anyOpen,
  weapons: { lendKit: (kit, out) => { if (gallery.practising) commands.execute('practice off', 'input'); gallery.stopRound(); pickadoll.lendKit(kit, out); }, returnKit: () => pickadoll.returnKit(), canLend: arenaCanLend }, ended: wasAsked => { if (gateways.on === GatewayId.PRICKSKYTT) { if (wasAsked) gateways.seeOut(); else gateways.end(); } } });
loop.addStepUpdate(dt => sniper.step(dt), PerfSection.PEOPLE);
// a round over, won or lost: E plays it again, on the same course
actions.interactions.add({ rank: INTERACTION_RANK.ARENA_AGAIN, reaches: true, offer: () => (arena.canPlayAgain && !game.ride ? { label: 'Play again', run: 'arena setup' } : null) });   // the setup screen first, holding the last round's picks: the track's in the training room
loop.addFrameUpdate(() => { arenaObstacleMeshes.update(); arenaPlate.update(); const isCrouchShown = arena.on && !game.ride; if (crouchButton.hidden === isCrouchShown) crouchButton.hidden = !isCrouchShown; if (!isCrouchShown && isCrouchKept) keepCrouch(false); }, PerfSection.EFFECTS);   // the crouch button only where there is cover to crouch behind, let go as it goes
// ?lab=heist: at night, steal Ängeln from the vault behind Gamla Bankgården, past two patrol cars that see you only where
// you're lit (#1722: src/game/heist-lab.ts, the HUD in heist-hud.ts, the props in render/heist-props.ts). Stepped after the chase
let heist: HeistLab | null = null;
// ?debug=senses and the console's senses: what the police, people and cats can see and hear, the rays sight casts and
// the noises (src/game/sense-debug.ts, drawn by render/sense-debug-view.ts; docs/plans/senses.md, "Debugging")
const NO_PATROLS: readonly HeistMarker[] = [];   // the heist's patrols before it runs: none, without a new array each frame
let senseDebugView: SenseDebugView | null = null;
let senseViewer: Npc | null = null;   // the person the debug view looks from: its line passes through their own body, as a witness's does
const senseLine = physicsClearLine(() => rapierLab?.world ?? null, () => (game.inCar ? game.pcar : null), () => senseDebug.rayLog, seeThrough, () => senseViewer);   // the debug view's line of sight: sightLine, from someone's eyes
const senseDebug: SenseDebug = new SenseDebug({ view: () => { if (!senseDebugView) { senseDebugView = new SenseDebugView(groundAt); scene.add(senseDebugView.group); } return senseDebugView; }, groundAt, clearLineFrom: n => { senseViewer = n as Npc | null; return senseLine; }, noises, muffle: (ax, az, bx, bz, max) => buildings.crossings(ax, az, bx, bz, max),
  get people() { return crowd.npcs; }, get cats() { return cats; }, wanted, get patrols() { return heist?.markers ?? NO_PATROLS; }, get deeds() { return witnessLab?.deeds ?? null; },
  you: youAsSeen, get policeLiftM() { return seenLiftM(0, player); },
  lightAt: (x, z) => lightAt(x, z, streetLamps), get dark() { return streetLamps.dark; }, get facing() { return view.camYaw; } });
senseDebug.shown = showsDebugView(DEBUG_PARAM, DebugView.SENSES);
registerSenseCommands(commands, senseDebug);
loop.addFrameUpdate(() => senseDebug.update(performance.now() / 1000));
if (lab.on('heist')) labLoad(Promise.all([import('./heist-lab'), import('./heist-hud'), import('./render/heist-props')])).then(([m, h, r]) => {
  const you = () => (game.ride ?? player);
  const run = new m.HeistLab({ spawnPolice: (x, z, hd) => addCar('polis', x, z, hd, CarMode.POLICE), removeCar, placeCar: c => loop.placeAfterSteps(c), wanted, lamps: streetLamps, cars, groundAt, toast, waypoint, clearLine: policeClearLine!, noises,
    get started() { return game.started; }, get you() { return you(); }, get speed() { return game.ride ? Math.abs(game.ride.v) : player.speed; },
    get onFoot() { return !game.ride; }, get youLift() { return policeLift(); }, get hidden() { return !!places.inside; }, get raggar() { return youRaggar(); } });
  const heistHud: HeistHud = new h.HeistHud({ heist: run, camera, stage: $('stage'), hearts: $('hp'), groundAt }), props: HeistProps = new r.HeistProps({ scene, groundAt, boxGeo, paintMat, plan: run.plan, doc: document, marks: markMeshes });
  heist = run;
  loop.addStepUpdate(dt => run.step(dt), PerfSection.POLICE);
  loop.addFrameUpdate(() => { heistHud.update(); props.update(run.state); });
}).catch(err => console.warn('Lab: heist failed', err));

// witnesses (#34; docs/plans/senses.md, "Witnesses"): a stolen car, a knock-down or a shot costs a star only when
// someone sees or hears it: they shout, then call, and the police are told where it happened, with lab heist (#1727; src/game/witness-lab.ts,
// the rules in sim/witnesses.ts, the ring over a caller in witness-hud.ts)
{
  let viewer: Npc | null = null;   // whose eyes the next line looks from: it passes through their own body
  const line = physicsClearLine(() => rapierLab?.world ?? null, () => (game.inCar ? game.pcar : null), () => senseDebug.rayLog, seeThrough, () => viewer);
  const fromViewer: ClearLine = (ax, ay, az, bx, by, bz) => (rapierLab?.world ? line(ax, ay, az, bx, by, bz) : false);   // nobody sees through walls before the physics world has loaded
  const run = new WitnessLab({ crowd, police: wanted.police, groundAt, lightAt: (x, z) => lightAt(x, z, streetLamps), get dark() { return streetLamps.dark; }, clearLineFrom: n => { viewer = n; return fromViewer; },
    houses: (ax, az, bx, bz, max) => buildings.crossings(ax, az, bx, bz, max), you: youAsSeen, star: (msg, at) => wanted.addStar(msg, undefined, at), shout: line => toast(line), calling: n => callerRings.calling(n) });
  const callerRings = new WitnessHud({ witnesses: run, camera, stage: $('stage'), groundAt, you: () => (game.ride ?? player), touch: coarse, say: line => hud.say(line) });
  run.registerCommands(commands);   // deed shot
  witnessLab = run;
  witnessRings = callerRings;
  loop.addStepUpdate(dt => run.step(dt), PerfSection.POLICE);
  loop.addFrameUpdate(() => callerRings.update());
}

// ?lab=crews: EPA-gänget hang behind their gang EPA in the car park behind Hemköp, and now and then all get in and cruise
// a lap or two of the village (#704: src/game/crews-lab.ts, the rules in sim/crews.ts, the members in render/crew-members.ts).
// Shoot or ram their car and their DJ fires the bass box at you as the bass cannon (#2136, bass-cannon-blasts.ts)
let crews: CrewsLab | null = null;
if (lab.on('crews')) labLoad(Promise.all([import('./crews-lab'), import('./render/crew-members'), import('./bass-cannon-blasts'), import('./sim/bass-cannon'), import('./render/bass-waves')])).then(([m, r, b, k, bb]) => {
  const waves: BassWaves = new bb.BassWaves({ scene, calmMotion, coarse });
  const blasts = new b.BassCannonBlasts({ crowd, ragdolls, player, get pcar() { return game.inCar ? game.pcar : null; }, shovePlayer, shake, knockDown: knockPlayer, groundAt, burst: (x, y, z) => waves.burst(x, y, z),
    shoveCar: (c, dvx, dvz) => { if (inGarage()) return; if (liveRapierDrive() && !isRidden(c.T)) rapierDrive!.shoveBy(dvx, dvz); else tugCar(c, dvx, dvz, 1); },   // over a step of 1 s, tugCar adds the whole shove at once; in the garage the car stands still; the bike is drive()'s, as the drive above
    damageCar: (c, n) => { if (!health.god && !inGarage()) damageCar(c, n); } });
  const cannon = { kicks: k.kickTrack(PIECES[PIECE.EPA_DUNK], EPA_DUNK_VOICE.KICK), get driving() { return game.inCar ? game.pcar : null; }, beatOf: (c: Car) => bassBoxes.beatOf(meshed(c)), blast: blasts.blast.bind(blasts), sendWave: blasts.sendWave.bind(blasts), get hidden() { return !!places.inside; }, toast };
  const run: CrewsLab = new m.CrewsLab({ addCar: (type, x, z, h, mode, colour) => addCar(type, x, z, h, mode, pickVariant(type, 0), colour), removeCar, placeCar: c => loop.placeAfterSteps(c), cars,
    get started() { return game.started; }, get you() { return game.ride ?? player; }, cannon,
    seat: { player, get onFoot() { return !game.ride && !places.inside; }, get aimYaw() { return view.camYaw; }, get firing() { return pickadoll.triggerHeld; }, lookingAt: (out, c) => pickadoll.crossInSight(out, meshed(c)), heightOf: c => meshed(c).mesh.position.y, shoot: (shot, k, seed, from, flare) => pickadoll.fireFrom(shot, k, seed, AmmoId.GEGGA, true, meshed(from), flare) } });   // up on a box you man, the weapons' trigger (X or the left button) fires it, and on touch the Fire button, which the weapons show while you're up (#2140)
  run.registerCommands(commands);   // crews angry
  const members: CrewMembers = new r.CrewMembers({ scene, crews: run.crews, groundAt, now: () => loop.drawnS, rides: c => run.rides(c), yawOf: c => bassBoxes.yawOf(meshed(c)), meshOf: c => meshed(c).mesh });
  crews = run;
  loop.addStepUpdate(dt => { members.remember(); run.step(dt); members.place(); }, PerfSection.TRAFFIC);   // remembered first, so they are drawn between where the step starts and leaves them
  loop.addFrameUpdate(members.draw, PerfSection.CROWD_MESHES);
  loop.addStepUpdate(dt => blasts.step(dt), PerfSection.TRAFFIC);   // the bass waves in flight, and their bursts
  let wavesDrawnS = loop.drawnS;
  loop.addFrameUpdate(alpha => { const now = loop.drawnS; waves.update(blasts.waves, clamp(now - wavesDrawnS, 0, 0.1), (1 - alpha) * STEP_S); wavesDrawnS = now; }, PerfSection.CROWD_MESHES);   // drawn between the steps, as far short of the last as the frame is
}).catch(err => console.warn('Lab: crews failed', err));

// An RC car, an RC plane and an RC helicopter by Torget (#703): E beside one takes its remote, and you steer it
// from where you stand (src/game/rc-lab.ts, the flights in sim/rc-plane.ts and sim/rc-heli.ts, their meshes in
// render/rc-plane-mesh.ts and render/rc-heli-mesh.ts). The helicopter's Down is Shift or the touch #p-down, added here
const OTHERS_RC_CAR = '#2f6fd0';   // another player's RC car is blue, so yours, red, is the one you know
toysLoad(Promise.all([import('./rc-lab'), import('./render/rc-plane-mesh'), import('./toy-workshop-hud'), import('./render/rc-heli-mesh'), import('./render/toy-parts-mesh'), import('./audio/toy-sound'), import('./toy-builds-store')])).then(([m, r, w, rh, tp, ts, tb]) => {
  const ownBuilds = new tb.ToyBuildsStore(() => localStorage);   // the builds you made at the workshop, kept between visits
  const downButton = $('p-down'), heliDown = input.addControl({}); heliDown.hold(downButton);   // no key of its own: Shift, run on foot, is read as it is held
  // Q and E turn a flying toy while you steer it, taken from the weapons' wheel and the action key for that long (m.TOY_KEYS)
  const toyKey = (code: string) => input.addControl({ codes: [code], claimsWhile: () => run.claimsKeys }), turnLeft = toyKey(m.TOY_KEYS.TURN_LEFT.code), turnRight = toyKey(m.TOY_KEYS.TURN_RIGHT.code);
  // C fires the helicopter's missiles, as the right mouse button does, and G swaps straight and homing, taken from the weapons' aim and ammo keys while it carries pods
  const missileKey = input.addControl({ codes: [m.TOY_KEYS.MISSILE.code], claimsWhile: () => run.launchersInHand }); input.addControl({ codes: [m.TOY_KEYS.SWAP_MISSILE.code], claimsWhile: () => run.launchersInHand, press: () => run.swapMissile() });
  // the toys' motors, each from where its toy is: the car's whine, the plane's propeller and its air, the helicopter's rotor; and their guns (src/game/audio/toy-sound.ts, #2004)
  const toySound: ToySound = new ts.ToySound(sounds, groundAt, () => sounds.ears.position);
  const lapBlocked = (toy: Car, h: number) => { const { x, z } = toy, pc = game.inCar ? game.pcar : null; if (pc ? m.carInLapWay(toy, h, pc) : m.inLapWay(x, z, h, player.x, player.z)) return m.LapBlock.SOMEONE; for (const n of crowd.npcs) if (m.inLapWay(x, z, h, n.x, n.z)) return m.LapBlock.SOMEONE; for (const c of colony.cats) if (m.inLapWay(x, z, h, c.x, c.z)) return m.LapBlock.SOMEONE; for (const c of cars) if (c !== toy && c !== pc && m.carInLapWay(toy, h, c)) return m.LapBlock.CAR; return m.LapBlock.CLEAR; };   // Lillebror's car waits for you, a pedestrian or a cat in its way, and a while for a car (sim/rc-laps.ts), another player's RC car among them; your car and the others by their whole body; a scan of each, ten times a second: no spatial index of the crowd or the cars to ask
  const run: RcLab = new m.RcLab({ coarse, lapBlocked,
    ownBuilds: () => ownBuilds.list(), keepOwn: b => ownBuilds.keep(b), get mouseFlies() { return settings.get(SETTINGS.FLY_WITH_MOUSE); }, get invertClimb() { return settings.get(SETTINGS.INVERT_CLIMB); }, get descending() { return !!keys.run || heliDown.held; }, get turn() { return (turnRight.held ? 1 : 0) - (turnLeft.held ? 1 : 0); }, game, view, player, get inside() { return !!places.inside; }, drive: (c, thr, steer, brake, dt, canDrift) => fleet.drive(c, thr, steer, brake, dt, canDrift), addCar: (t, x, z, h, mode, model, colour) => addCar(t, x, z, h, mode, model, colour), placeCar: c => loop.placeAfterSteps(c), collide, toast,
    world: { groundAt, roofAbove: (x, z) => roofsOnFoot.aboveGround(x, z), inWater }, get fireHeld() { return pickadoll.triggerHeld; }, get missileHeld() { return pickadoll.aimButtonHeld || missileKey.held; }, rnd: makeRnd(7030), soundBreak: (x, y, z, ms, isSplash) => impactSound.toyBroke(x, y, z, ms, isSplash), soundHit: (ammo, x, y, z) => toySound.hit(ammo, x, y, z), fireShot: (shot, sizeK, seed, ammo, flare, flight, toy) => { pickadoll.fireFrom(shot, sizeK, seed, ammo, true, null, flare, flight, toy === ToyKind.PLANE); if (!flare) toySound.fired(shot.x, shot.y, shot.z); } }, RC_STAND_SPOT, RC_STAND_SPOT.h);   // a gun's shot sounds here; a missile's its flare's launch and its burn (pickadoll.ts); only the plane's shots hit other players' planes, as the fights are between planes
  const planeMesh: RcPlaneMesh = new r.RcPlaneMesh(scene), drawn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 }, aimCross: RcAimCross = new r.RcAimCross(scene, camera, () => renderer.getSize(_viewSize).y), aimAt = { x: 0, y: 0, z: 0 }, aimTurn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 },
    aimTarget: RcAimTarget = new r.RcAimTarget(scene, camera, () => renderer.getSize(_viewSize).y), targetAt = { x: 0, y: 0, z: 0 }, targetTurn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };   // and where the mouse aims, flying with it: the cross comes into it as the toy turns after the mouse
  // an RC car's parts on its sprung body (render/toy-parts-mesh.ts): yours, and other players' (lab multiplayer), made the first time each is drawn
  const toyCarParts = new WeakMap<Car, ToyParts>(), fitCar = (c: Car, build: ToyBuild, dt: number) => { let parts = toyCarParts.get(c); if (!parts) toyCarParts.set(c, parts = new tp.ToyParts(meshed(c).body, false)); parts.build(build); parts.update(Math.min(1, Math.abs(c.v) / c.T.max), dt); };   // its propeller turns with its speed, which this computer has for another player's car as for its own, so both turn alike
  let last = performance.now();
  loop.addFrameUpdate(alpha => { const now = performance.now(), dt = game.paused ? 0 : Math.min(0.1, (now - last) / 1000), p = run.plane; last = now;
    planeMesh.shown = run.lent;   // the plane only once Lillebror has lent the toys
    planeMesh.build(run.shownBuildOf(ToyKind.PLANE)); fitCar(run.car, run.shownBuildOf(ToyKind.CAR), dt);   // drawn as the build mode shows them while it is open on one, so a pick changes the toy at once; drawn again only when the build changes
    planeMesh.update(run.planePose(alpha, drawn), p.onGround || p.downed ? p.thr : Math.max(p.thr, 0.08), run.planeBroken, dt);   // gliding, the air turns the propeller a little; shot down, it stands still
    planeMesh.mark(p.wear, p.paint, p.paintAmmo);   // what other players' guns did to it (lab multiplayer)
    aimCross.update(run.aimMark(alpha, aimAt, aimTurn) ? aimAt : null, aimTurn, dt);   // where the guns of the plane or the helicopter you fly aim
    aimTarget.update(run.aimTarget(alpha, targetAt, targetTurn) ? targetAt : null, targetTurn); });
  rcHitTick = (ammo, at) => { aimCross.tick(ammo); toySound.hit(ammo, at.x, at.y, at.z); };
  const heliMesh: RcHeliMesh = new rh.RcHeliMesh(scene), heliDrawn = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  let lastHeli = performance.now();
  loop.addFrameUpdate(alpha => { const now = performance.now(), dt = game.paused ? 0 : Math.min(0.1, (now - lastHeli) / 1000); lastHeli = now;
    heliMesh.build(run.shownBuildOf(ToyKind.HELI)); heliMesh.update(run.heliPose(alpha, heliDrawn), run.heliRotor, run.heliBroken, dt); if (!run.lent) heliMesh.hide();   // only once Lillebror has lent the toys: update shows it, so hidden after
    const noDown = run.steering !== ToyKind.HELI; if (downButton.hidden !== noDown) { downButton.hidden = noDown; if (noDown) heliDown.dropAll(); } });   // the touch Down button only while you fly the helicopter; taken away mid-press, it lets go
  // B at a toy you don't steer: its build mode, a workshop screen with the camera round the toy (src/game/toy-workshop.ts, toy-workshop-hud.ts); you stand still meanwhile
  const workshopHud = w.toyWorkshopHud({ stage: $('stage'), canvas, body: document.body, workshop: run.workshop, panels, toast });
  loop.addFrameUpdate(() => workshopHud.update());
  // the toy you steer's height against its build's ceiling and distance against its remote's range: in the speed plate (ui/ToyGauges.svelte), and as the opt-in altimeter above it (ui/Altimeter.svelte)
  const toyGauges = new ToyGauges(); mount(ToyGaugesView, { target: $('speed'), props: { gauges: toyGauges } }); mount(AltimeterView, { target: $('br'), anchor: $('speed'), props: { gauges: toyGauges } }); loop.addFrameUpdate(() => toyGauges.update(run.reach, settings.get(SETTINGS.RC_ALTIMETER)));
  loop.addFrameUpdate(() => toySound.update(run, game.paused), PerfSection.AUDIO);
  rc = run;
  const missileNow: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  toyLock = out => { const spec = run.homingMissileNow(missileNow); return !!spec && pickadoll.lockFor(missileNow, spec, out); };
  startRcChallenges(run, ownBuilds);
  if (lab.on('multiplayer')) labLoad(import('./net/remote-toys')).then(t => { rcOthers = new t.RemoteToys({ addCar: (x, z, h) => addCar('rc', x, z, h, CarMode.REMOTE, null, OTHERS_RC_CAR), removeCar, placeCar: c => placeCar(meshed(c)), fitCar, makePlane: () => new r.RcPlaneMesh(scene), makeHeli: () => new rh.RcHeliMesh(scene), groundAt, clock: () => performance.now(), fireShot: (shot, sizeK, seed, ammo, flare, flight) => pickadoll.fireFrom(shot, sizeK, seed, ammo, false, null, flare, flight), rnd: makeRnd(7031), youAt: () => camera.position }); }).catch(err => console.warn('Lab: the RC toys in multiplayer failed', err));
}).catch(err => { toysFailed = true; console.warn('The RC toys failed', err); });
// What you play with the RC toys, which Lillebror's screen picks (src/game/rc-play.ts): a toy and its build,
// and free roam or its challenge. The plane's rings round Torget (#2068) and the car's time trial through gates on the
// ground (src/game/ring-run.ts, the rules in sim/ring-course.ts, the rings and the cones in render/ring-meshes.ts), and
// the helicopter's delivery round (delivery-run.ts, sim/delivery.ts, render/delivery-meshes.ts), with one clock plate and
// finish panel for them all (ring-course-hud.ts). Each best time is kept between visits with the other records. Each
// player plays alone: nothing of it goes to a room
let rings: RingRun | null = null, trial: RingRun | null = null, delivery: DeliveryRun | null = null, rcPlay: RcPlay | null = null;
function startRcChallenges(toys: RcLab, ownBuilds: ToyBuildsStore) {
  toysLoad(Promise.all([import('./ring-run'), import('./sim/ring-course'), import('./render/ring-meshes'), import('./ring-course-hud'), import('./delivery-run'), import('./sim/delivery'), import('./render/delivery-meshes'), import('./rc-play')])).then(([m, c, r, h, d, sd, dm, p]) => {
    const play: RcPlay = new p.RcPlay({ commands, rc: toys, builds: ownBuilds, records, game, offFirst: () => actions.offFirst, standAt: (x, z, h) => gatewayStandAt(x, z, h), openSetup: (setup, values, focusOn) => modeSetup.open(setup, values, focusOn), world: D, peers: () => lab.on('multiplayer') ? (net?.peers ?? 0) : null, redraw: () => loop.redraw() });   // the screen's cards sketch their courses over D's streets; a dogfight card only with multiplayer on
    const world = { groundAt, roofAbove: (x: number, z: number) => roofsOnFoot.aboveGround(x, z) }, carAt = { x: 0, y: 0, z: 0 };
    const ringRun: RingRun = new m.RingRun({ runner: { get on() { return play.challengeOn(ToyKind.PLANE) && !toys.planeBroken; }, get at() { return toys.plane; }, get pick() { return play.picks; } }, groundAt, records,
      heard: (e, k) => { h.ringHeard(courseHud, ringRun, e, k, loop.drawnS); if (e === m.RunEvent.MISSED) ringMeshes.flash(k % c.TORGET_RINGS.rings.length, loop.drawnS); else if (e !== m.RunEvent.ENDED) sounds.play(SOUND.RANGE_HIT); } }, c.TORGET_RINGS);   // the range's bell for a ring flown through, as for a board hit
    const trialRun: RingRun = new m.RingRun({ runner: { get on() { return play.challengeOn(ToyKind.CAR); }, get at() { const k = toys.car; carAt.x = k.x; carAt.z = k.z; carAt.y = groundAt(k.x, k.z); return carAt; }, get pick() { return play.picks; } }, groundAt, records,
      heard: (e, k) => { h.ringHeard(courseHud, trialRun, e, k, loop.drawnS); if (e === m.RunEvent.MISSED) trialMeshes.flash(k % c.TORGET_TRIAL.rings.length, loop.drawnS); else if (e !== m.RunEvent.ENDED) sounds.play(SOUND.RANGE_HIT); } }, c.TORGET_TRIAL);   // the car's point on the ground under it, so only how far to the side it passes a gate counts
    const roundRun: DeliveryRun = new d.DeliveryRun({ carrier: { get on() { return play.challengeOn(ToyKind.HELI) && !toys.heliBroken; }, get at() { return toys.heli; }, get pick() { return play.picks; } }, world, records,
      heard: (e, k) => { h.deliveryHeard(courseHud, roundRun, e, k, loop.drawnS); if (e === d.RoundEvent.BROKE) toast(h.PARCEL_BROKE_LINE); else if (e !== d.RoundEvent.ENDED) sounds.play(SOUND.RANGE_HIT); } }, sd.KIOSK_ROUND);
    const ringMeshes: RingMeshes = new r.RingMeshes(scene, c.TORGET_RINGS.rings, groundAt, () => calmMotion.matches), trialMeshes: RingMeshes = new r.RingMeshes(scene, c.TORGET_TRIAL.rings, groundAt, () => calmMotion.matches, c.GateLook.CONES);
    const parcel: DeliveryMeshes = new dm.DeliveryMeshes(scene, sd.KIOSK_ROUND, world), heliAt = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
    const views = [h.ringHud(ringRun, groundAt), h.ringHud(trialRun, groundAt), h.deliveryHud(roundRun, world)];
    const courseHud: RingCourseHud = new h.RingCourseHud({ stage: $('stage'), tr: $('tr'), run: () => views.find(v => v.flying) ?? null, camera });
    loop.addStepUpdate(dt => { ringRun.step(dt); trialRun.step(dt); roundRun.step(dt); });   // after the toys' step, which moved them
    loop.addFrameUpdate(alpha => { const n = c.TORGET_TRIAL.rings.length;
      ringMeshes.draw(ringRun.state.next, ringRun.flying, loop.drawnS); trialMeshes.draw(trialRun.state.next % n, trialRun.flying, loop.drawnS);   // a lapped course's gates lit for the lap you're on
      parcel.draw(roundRun.state, roundRun.flying, toys.heliPose(alpha, heliAt)); courseHud.update(loop.drawnS); });
    rings = ringRun; trial = trialRun; delivery = roundRun; rcPlay = play;
  }).catch(err => { toysFailed = true; console.warn('The RC toys\' challenges failed', err); });
}
// ?lab=knallen: Knallen and Dragen walk a round of the village by day, the same for everyone on the same date, and at night
// Dragen walks the woods by their camp as Draugr, watching and following you at a distance (src/game/knallen-lab.ts, the
// rules in knallen-round.ts, the meshes in render/knallen-meshes.ts)
let knallenLab: KnallenLab | null = null;
if (lab.on('knallen')) labLoad(Promise.all([import('./knallen-lab'), import('./render/knallen-meshes'), import('./render/draugr-disguise')])).then(([m, r, disguise]) => {
  // Draugr's disguise: he changes only while nobody sees him, which is your camera's view, from the camera's own height (up on a roof too), along the police's sightLine (past the houses, roofs, hedges, board fences, parked cars and the ground; the car you drive is no cover) to the top of the tallest tree (knallen-lab.ts); not the trees, which aren't in the physics world
  const eye = { x: 0, y: 0, z: 0, h: 0, halfFovRad: 0 }, views = [eye], noViews: never[] = [], dir = new THREE.Vector3();
  const knallenViews = () => { if (places.inside) return noViews; camera.getWorldDirection(dir); eye.x = camera.position.x; eye.y = camera.position.y; eye.z = camera.position.z; eye.h = Math.atan2(dir.x, -dir.z); const tanV = Math.tan((camera.fov * Math.PI) / 360), ahead = Math.hypot(dir.x, dir.z) - tanV * Math.abs(dir.y); eye.halfFovRad = ahead <= 0 ? Math.PI : Math.atan2(tanV * camera.aspect, ahead); return views; };   // across the screen, out to the corners: pitched up or down, the corners furthest from the horizon take in more to the sides, and once the top or bottom edge reaches past straight up or down every bearing is on screen, so it counts as all round (π) and he waits
  const run = new m.KnallenLab({ data: D, roads, collide, inWater, clock: dayClock, walkOffset, you: () => (places.inside ? null : game.ride ?? player), onFoot: () => !game.ride, trees: allTreeSpots, views: knallenViews, clearLine: sightLine, groundAt, treeStanding: i => treeStanding(i), treeCopyable: i => disguise.showsScarf(drawnTrees[i]) });
  run.step(0);   // its pose for this hour now, not the placeholder it's made with, so its first frame isn't drawn at the camp
  const meshes = new r.KnallenMeshes({ scene, doc: document, groundAt, pose: run.pose, draugr: run.stalker.draugr, now: () => loop.drawnS, trees: drawnTrees, calmMotion });
  knallenLab = run;
  loop.addStepUpdate(dt => { meshes.remember(); run.step(dt); });   // remembered first, so they are drawn between where the step starts and leaves them
  loop.addFrameUpdate(meshes.draw);
}).catch(err => console.warn('Lab: knallen failed', err));
// ?lab=horses (#97): three farm horses graze in a paddock by Månsagården, and the most curious comes to the fence when you
// stand by it on foot, for E to pet it over the fence (src/game/horses-lab.ts, the rules in sim/horses.ts, the paddock in
// sim/paddock.ts, the meshes in render/horse-meshes.ts)
if (lab.on('horses')) labLoad(Promise.all([import('./horses-lab'), import('./render/horse-meshes')])).then(([m, r]) => {
  const run = new m.HorsesLab({ you: () => (game.ride || places.inside ? null : player), where: () => player, world: { collide, bounds: BOUNDS }, getOn: actions.getOnRide, commands, interactions: actions.interactions, toast, refusal: () => actions.refusal({ reaches: true }) });
  const meshes = new r.HorseMeshes({ scene, groundAt, geoCache, boxGeo, paintMat, blob, horses: run.herd.horses, now: () => loop.drawnS, rider: { person: player.mesh, pose: gallop => playerPose.ride(gallop) } });
  horsesLab = run;
  loop.addStepStart(meshes.remember);   // remembered as each step starts, before the loop moves the horse you ride, so each is drawn between where the step starts and leaves it
  loop.addStepUpdate(dt => { if (game.started) run.step(dt); });   // only after Start, as the dog and the moose, so the herd's rolls start there
  loop.addFrameUpdate(meshes.draw);
}).catch(err => console.warn('Lab: horses failed', err));
// ?character=conny: Conny's farts, a boost, a hover and a slam, on Jump and Use (#1527: src/game/conny-lab.ts, the rules in sim/conny.ts)
let conny: ConnyLab | null = null;
if (worn[Item.RAKETEN] >= 1) labLoad(Promise.all([import('./conny-lab'), import('./render/conny-fx')])).then(([m, fx]) => {
  conny = new m.ConnyLab({ player, get busy() { return !!game.ride || !!places.inside; }, doc: document, hearts: $('hp'), fx: new fx.ConnyFx({ scene, calmMotion }), groundAt,
    stare: (o, r, s) => crowd.stare(o, r, s), scareCat: o => { const k = colony.owned; if (k && Math.hypot(k.x - o.x, k.z - o.z) < m.CAT_SCARE_M) colony.scare(o); }, shake, has: canPower });
  loop.addFrameUpdate(() => conny?.draw(loop.drawnS));
  wornMoves[Item.RAKETEN] = conny.moves; joinPowers();
}).catch(err => console.warn('Lab: characters failed (raketen)', err));
// ?character=lillebror: EPA-lillebror's sneakers, a burst of super speed on Jump while running (#1538: src/game/lillebror-lab.ts,
// the rules in sim/lillebror.ts). ?wear= can give him Conny's rocket too
let lillebror: LillebrorLab | null = null;
if (worn[Item.DOJORNA] >= 1) labLoad(Promise.all([import('./lillebror-lab'), import('./render/sneaker-tracks').then(async t => ({ ...t, ...(await import('./render/afterimage')) }))])).then(([m, fx]) => {
  lillebror = new m.LillebrorLab({ get busy() { return !!game.ride || !!places.inside; }, doc: document, hearts: $('hp'), tracks: new fx.SneakerTracks({ scene, calmMotion }), groundAt, roofs: roofsOnFoot, get riding() { return game.inCar && !!game.pcar && isRidden(game.pcar.T); }, size: k => { if (lillebrorBody) player.mesh.scale.setScalar(k); }, afterimage: new fx.Afterimage({ scene, source: player.mesh, calmMotion }), fool: (at, s) => wanted.fool(at, s), has: canPower, hopsInBurst: hasPower(Move.BOOST), gravityMs2: () => conny?.gravityMs2 ?? HOP.gravityMs2 });
  loop.addFrameUpdate(() => lillebror?.draw(loop.drawnS));
  wornMoves[Item.DOJORNA] = lillebror.moves; joinPowers();
}).catch(err => console.warn('Lab: characters failed (dojorna)', err));
// Armbandet, Kaparen's bracelet, with ?lab=characters&wear=armbandet: U or the touch Cloak button, and nobody sees you for a few seconds
// (src/game/cloak-lab.ts, the rules in sim/cloak.ts). Its U key and #p-cloak are added here, behind the flag. Loaded on
// the move, not the item, as this code is the cloak alone: the bracelet's tier 1 will come with Kaparen's lab
let cloak: CloakLab | null = null;
if (hasWearParam && hasPower(Move.INVISIBILITY)) labLoad(Promise.all([import('./cloak-lab'), import('./render/shimmer')])).then(([m, fx]) => {
  cloak = new m.CloakLab({ shimmer: new fx.Shimmer({ scene, source: player.mesh, calmMotion }), doc: document, hearts: $('hp'), player, get busy() { return !!game.ride || !!places.inside; }, show: v => { player.mesh.visible = v; }, fool: (at, s) => wanted.fool(at, s), unfool: () => wanted.unfool(), get stars() { return wanted.stars; }, quick: hasPower(Move.QUICK_VANISH) });
  input.addControl({ codes: [CLOAK_KEY.CODE], press: () => cloak?.vanish() }).hold($('p-cloak'));
  $('p-cloak').setAttribute('aria-keyshortcuts', CLOAK_KEY.LABEL);
  loop.addFrameUpdate(() => { if (!cloak) return; cloak.draw(loop.drawnS); $('p-cloak').hidden = !!game.ride || !!places.inside; });   // where it can't work, no button
}).catch(err => console.warn('Lab: characters (armbandet) failed', err));
loop.addStepUpdate(() => kioskVisits.see(kioskSide(), nearPlace()?.kind === 'kiosk', dayClock.real ? dayClock.real.year * 1000 + dayClock.real.day : null));   // when you've left her hatch, and a night between two visits, for her greeting
loop.addStepUpdate(dt => kioskBack.update(dt));   // the back hatch's rules, stepped apart from what draws and hears it
kioskShutter.update(hourOf(dayClock), 0); loop.addStepUpdate(dt => kioskShutter.update(hourOf(dayClock), dt));   // so is the front shutter (src/game/kiosk-shutter.ts), before what draws and hears it
// the kiosk keeper behind the open hatch, who rolls its shutter down at closing and up on her night side (#1521)
const kioskBase = kioskBaseY(heightfield);   // Torggrillen's base, which its hatches are built on
const shutterSound = new ShutterSound(sounds, kioskBase);   // heard at the hatch as it starts to roll, up from the house's base, not the slope by its wall (src/game/audio/shutter-sound.ts)
const backSound = new BackHatchSound(sounds, kioskBase);   // the knock on its back wall, and the hatch there sliding up (src/game/audio/back-hatch-sound.ts)
const kioskKeeper = new KioskKeeperMeshes(scene, hAt);
const tendKiosk = () => { shutterSound.update(kioskShutter.downShare); backSound.update(kioskBack); kioskKeeper.update(kioskShutter, kioskBack.openShare); };
tendKiosk();
loop.addStepUpdate(tendKiosk);   // on the game's steps: the shutter stands still while paused
loop.addStepUpdate(dt => kioskKeeper.watch(game.ride ?? player, dt));   // by day she turns to look at you as you pass the hatch
// the WebGPU renderer: the sky's and the water's TSL ports in, and what can't be drawn yet out, before the first frame
try { const hidden = gpu.port(scene, skyDome, waterLook.materials, sunStreaks, streetLights, [litWindows, windowSpill]); console.info(`WebGPU renderer draws on ${gpu.backend}${gpu.softwareGpu ? ' in software' : ''}${hidden.length ? `; not drawn: ${hidden.join(', ')}` : ''}`); } catch (err) { console.warn('WebGPU renderer could not port the scene', err); }
// the engine of the car you drive follows it every frame, and is quiet under the pause menu (src/game/audio/engine-sound.ts)
const engineSound = new EngineSound(sounds, mixer, groundAt, () => performance.now() / 1000);
// The camera is the ears: a sound with a place is heard from its side of it, quieter with distance. ?place=off plays
// them flat, to hear what a place adds, and ?place=hrtf as a head hears them (src/game/audio/place.ts).
{ const place = new URLSearchParams(location.search).get('place'); sounds.placing = place === PlaceSetting.OFF || place === PlaceSetting.HRTF ? place : null; }
const _look = new THREE.Vector3();
// in the driver's seat the world is heard through the car's body
loop.addFrameUpdate(() => { mixer.inside = game.inCar && cockpit.inside; camera.getWorldDirection(_look);
  sounds.ears.set(camera.position.x, camera.position.y, camera.position.z, _look.x, _look.y, _look.z); }, PerfSection.AUDIO);
// The space the world's sounds are heard in: the nearest house on either side of you, left and right as the camera looks
// (its view along the ground, so the driver's seat, off the car's middle, hears the same sides), or beside the camera behind the RC toy you steer, a few times a second. ?space=off plays the mix dry, to hear what the houses add.
mixer.space.enabled = new URLSearchParams(location.search).get('space') !== SpaceSetting.OFF;
const wallsNow = { leftM: Infinity, rightM: Infinity }; let wallsIn = 0;
const WALLS_EVERY_FRAMES = 10;
loop.addFrameUpdate(() => {
  if (--wallsIn > 0) return; wallsIn = WALLS_EVERY_FRAMES;
  const at = rc?.steering ? camera.position : game.ride ?? player, fx = _look.x, fz = _look.z, len = Math.hypot(fx, fz) || 1;
  mixer.space.set(wallsBeside(buildings, at.x, at.z, fx / len, fz / len, SPACE_RANGE_M, wallsNow));
}, PerfSection.AUDIO);
loop.addFrameUpdate(() => engineSound.update(game.inCar ? game.pcar : null, game.paused, game.lastCar ?? soldFrom), PerfSection.AUDIO);
// hits: crashes, people knocked down and props knocked over, each as hard as it was (src/game/audio/impact-sound.ts)
const impactSound = new ImpactSound(sounds, groundAt, () => game.clockS, () => cars);
// tree trunks: they stop cars, people and shots, and a car hitting one hard enough for its weight snaps it, and it falls.
// Added here, after everything placed round the trees (the furniture, the town trees, the parked cars), which asked collide without them
{
  // the forests' and the streets' trees, which snap, then the town and bank trees this quality draws: the big ones stand as landmarks,
  // the young ones snap as a birch does. A phone draws fewer young trees, and only those it draws are there to hit
  const n = allTreeSpots.length / 3, trunkSpecs = [], keptByTrunk = new Map<number, number>();
  for (let i = 0; i < n; i++) trunkSpecs.push({ x: allTreeSpots[i * 3], z: allTreeSpots[i * 3 + 1], r: drawnTrees[i].trunkR, canSnap: true });
  vegetation.draw.kept.forEach((p, k) => {
    if (!p.archetype) return;
    const young = p.priority === VegetationPriority.YOUNG;
    if (young) keptByTrunk.set(trunkSpecs.length, k);
    trunkSpecs.push({ x: p.x, z: p.z, r: trunkFootRadiusM(p.archetype) * p.scale, canSnap: young });
  });
  const trunks = new TreeTrunks(trunkSpecs), falls = new TreeFalls(i => {
    if (i < n) return drawnTreeFall(drawnTrees[i]);
    const k = keptByTrunk.get(i);
    return k === undefined ? null : { ...vegetation.draw.partsOf(k), sunkM: 0 };
  });
  buildings.addBarrier(trunks); treeTrunks = trunks;
  treeStanding = i => trunks.isStanding(i);   // Draugr's disguise copies only a standing tree (?lab=knallen)
  // a snap that costs the car enough speed is a crash too, with its damage, sound and jolt: a big spruce, or a birch taken by a light bike
  const snapped = (c: Car, i: number, dx: number, dz: number, lostMs: number) => {
    const d = liveRapierDrive(); if (d) rapierSafely(() => d.trunkSnapped(i)); falls.topple(i, dx, dz); const t = trunks.trunks[i]; impactSound.propDown(IMPACT.WOOD, t.x, t.z);
    if (lostMs < CRASH_MIN_MS) return;
    const cracks = crackLevel(c.dmg); crashes.crash(c, null, lostMs); impactSound.crash(c, null, lostMs, t, crackLevel(c.dmg) > cracks); };
  // traffic, and a crew's car on its lap (lab crews), keep to their lane and aren't pushed out of walls, so they never meet a trunk; the police snap only thin trees, small birches, so the spruce forest is a way to lose them
  loop.addStepUpdate(dt => { for (const c of cars) if (c.mode !== CarMode.AI && c.mode !== CarMode.CREW) snapTreesAhead(c, trunks, dt, snapped, c.mode === CarMode.POLICE ? POLICE_SNAP_MAX_R_M : undefined, liveRapierDrive()?.drives(c) ?? false); });   // the Rapier car's chassis is a box, whose corners reach past drive()'s capsule
  let fallsDrawnS = loop.drawnS;
  loop.addFrameUpdate(() => { const now = loop.drawnS, dt = clamp(now - fallsDrawnS, 0, 0.1); fallsDrawnS = now; falls.update(dt); });
}
// the driver's door, opened as you get in and out and shut as the drawn door lands (src/game/audio/door-sound.ts)
const doorSound = new DoorSound(sounds, groundAt, () => loop.drawnS);
loop.addFrameUpdate(() => { doorSound.update(game.inCar ? game.pcar : null, game.lastCar ?? soldFrom); soldFrom = null; }, PerfSection.AUDIO);
// the garage's try-on of a horn (#465): picking one on the lift honks it once, so you hear it before you pay; opening the garage doesn't, and closing it ends a try-on still sounding
let liftHorn: string | null = null;   // the horn slot of the car on the lift when last looked ('' for its own horn), null with the garage shut
function tryHornOnLift() { const c = garage.car, now = c ? c.parts[PART_SLOTS.HORN] ?? '' : null; if (c && liftHorn !== null && now !== liftHorn) hornSound.preview(c); if (!c && liftHorn !== null) hornSound.endPreview(); liftHorn = now; }
loop.addFrameUpdate(() => { tryHornOnLift(); hornSound.update(game.inCar ? game.pcar : null, game.paused); }, PerfSection.AUDIO);
// its tyres squeal as they slide: a drift, a hard stop from speed, flooring it from a standstill (src/game/audio/tyre-sound.ts)
// what the wheels slide on: the streetscape where it is (a sidewalk, a verge, a car park), else the road you are on, else grass
const surfaceUnder = (x: number, z: number) => streetIndex?.laidWithAt(x, z) ?? roads.surfaceAt(x, z);
const tyreSound = new TyreSound(sounds, groundAt, surfaceUnder, makeRnd(5802));   // own stream: it rolls during play
loop.addFrameUpdate(() => tyreSound.update(game.inCar ? game.pcar : null, game.paused), PerfSection.AUDIO);
// the nearest few cars that pass you, traffic and the police, each its engine and its squeal (src/game/audio/other-cars.ts, #1181)
const otherCarsSound = new OtherCarsSound(sounds, mixer, groundAt, surfaceUnder, () => performance.now() / 1000, makeRnd(5803));   // own stream: it rolls during play
loop.addFrameUpdate(() => { if (game.started) otherCarsSound.update(cars, game.inCar ? game.pcar : null, camera.position.x, camera.position.z, game.paused); }, PerfSection.AUDIO);
// each police car in the chase wails from its roof, winding up as it joins and down as it drops out (src/game/audio/siren-sound.ts, #1426)
const sirenSound = new SirenSound(sounds, groundAt, () => performance.now() / 1000, makeRnd(5804));   // own stream: it rolls during play
loop.addFrameUpdate(() => { if (game.started) sirenSound.update(wanted.police, wanted.stars, camera.position, game.inCar ? game.pcar : null, game.paused); }, PerfSection.AUDIO);
// a burst tyre thumps once a turn, and the car wades and splashes in water (src/game/audio/wheel-sound.ts)
const wheelSound = new WheelSound(sounds, groundAt, () => game.clockS);
loop.addFrameUpdate(() => wheelSound.update(game.inCar ? game.pcar : null, game.paused), PerfSection.AUDIO);
// the places around you: birds where the trees are, the lake lapping near it, the wind over open ground, heard from the
// camera once the game has started, each as loud as how much of it is near (src/game/audio/ambience-sound.ts, #131)
const surroundings = new Surroundings({ lakeAt: (x, z) => waterBodies.lakeAt(x, z), lakes: waterBodies.lakes, trees: allTreeSpots, buildings: buildings.footprints });   // lakes, not rivers: a river doesn't lap
const ambienceClock = { hour: 0, night: 0, windMps: parseCloudConfig(new URLSearchParams(location.search), coarse).windSpeedMps };   // the wind the clouds drift on, ?wind=from°,m/s
// the real clock reaches the birds as the game's own day and skip, so its dawn and dusk run smoothly
const ambienceSound = new AmbienceSound(sounds, surroundings, () => gameMomentOf(dayClock, ambienceClock));
loop.addFrameUpdate(() => { if (game.started) ambienceSound.update(camera.position.x, camera.position.z, !!places.inside || !!roomAt(rooms, camera.position.x, camera.position.z, camera.position.y), performance.now() / 1000); }, PerfSection.AUDIO);
// your footsteps on foot, of what you step on, in time with your feet, and a thump as you land (src/game/audio/step-sound.ts, #1411)
// music from places in the village (src/game/audio/placed-music.ts, #704): a feature adds a source; only the nearest is heard, standing back under the game's own music
const placedMusic = new PlacedMusic({ pieces: PIECES, sound: sounds, maxVoices: coarse ? MUSIC_VOICES.PHONE : MUSIC_VOICES.DESKTOP, scoreOn: () => music.isPlaying, yieldsToScore: coarse, now: () => game.clockS });   // the game's clock, not the page's: the crews' cannon fires on a box's beat (lab crews), so it runs as the game does below 15 fps and stands still while paused; the steps' own, as the cannon fires in them (rule 5)
loop.addFrameUpdate(() => { if (game.started) placedMusic.update(game.paused); }, PerfSection.AUDIO);
// the bass boxes (src/game/bass-boxes.ts, #704): a car wearing one plays EPA-dunk from it and shows its beat; EPA-gänget's gang EPA (lab crews) wears one
const bassBoxes = new BassBoxes({ cars: cars as RenderedCar[], music: placedMusic, piece: PIECE.EPA_DUNK, armed: c => !!crews?.armed(c), makeBeat: () => new BassBoxBeat({ scene, camera, calmMotion, coarse, piece: PIECES[PIECE.EPA_DUNK], kickVoice: EPA_DUNK_VOICE.KICK }) });
let boxesDrawnS = 0;
loop.addStepUpdate(bassBoxes.remember);   // before the crews' steps turn a turret (lab crews), registered after this
loop.addFrameUpdate(alpha => { const now = loop.drawnS, dt = clamp(now - boxesDrawnS, 0, 0.1); boxesDrawnS = now; if (game.started) bassBoxes.update(dt, alpha); }, PerfSection.CAR_MESHES);
const stepSound = new StepSound(sounds, groundAt, surfaceUnder, inWater, (x, z) => swimmingNow(false, waterLevelAt(x, z) - groundAt(x, z), bodySizeK()));   // landing where you'd swim splashes (#92)
loop.addFrameUpdate(() => stepSound.update(game.ride ? null : player, game.paused), PerfSection.AUDIO);

loop.start();
setup.finish();   // Start is ready

// ---------- test hook: read-only state for the smoke tests (src/game/test-hook.ts) ----------
installTestHook({ get pixelRatio() { return renderer.getPixelRatio(); }, get glassBroken() { return breakables.brokeAtById.size; }, game, view, player, loader, health, cars, get driftFx() { return driftFx.report; }, get swing() { return melee.swing?.move ?? null; }, track: raceTrack, labs: lab.list(), get mapOpen() { return mapOverlay.open; }, get waypoint() { return waypoint.current; }, get inventoryOpen() { return inventoryScreen.isOpen; }, get menuTab() { return pause.tab; }, get remotePlayers() { return net ? net.peers : null; }, get multiplayer() { return friends?.phase ?? null; }, get remoteOnFoot() { return net ? net.onFoot : null; }, get styled() { return loop.styled; }, get cockpit() { return cockpit.inside; }, get rider() { return bikeRider.state; }, get carEntry() { return carEntry.state; }, get climb() { return loop.climbing; }, get dive() { const d = loop.diving; return { ...d, last: d.last && { kind: d.last.kind, score: d.last.score } }; }, get firstPerson() { return firstPerson.on; }, get ragdolls() { return ragdolls.count; }, get minimapLayers() { return Object.values(MinimapLayer).filter(l => minimapLayers[l.id]).map(l => l.id); }, get drops() { return { lying: drops.list.map(d => d.kind), placed: drops.placed.length }; }, get thrownOff() { return rider.down; }, get pedestrians() { return crowd.npcs.length; }, get bathers() { return crowd.npcs.filter(n => n.bathe).length; }, speech, get rapier() { return rapierLab; }, get pickadoll() { return pickadoll.state; }, get gunBench() { return gunBench.state; }, get gallery() { return gallery.state; }, get sniper() { return sniper.report; }, get arena() { return { on: arena.on, traffic: cars.filter(c => c.mode === CarMode.AI).length, people: crowd.npcs.filter(n => !n.fighter).length, bots: arena.botCount, obstacles: arena.obstacles.items.length, challenge: arena.challenge, up: arena.botsUp, aiming: crowd.npcs.filter(n => (n.fighter?.aimS ?? 0) > 0).length, fighter: arena.fighter && { ...arena.fighter } }; }, get rc() { return rc ? { ...rc.report, stand: rc.stand, others: rcOthers?.report ?? null } : null; }, get pastorn() { return { x: pastornTalk.pose.x, z: pastornTalk.pose.z, node: pastornTalk.node }; }, get gateway() { return { near: gateways.near()?.gateway.id ?? null, on: gateways.on, reading: noteScreen.reading }; }, get rings() { return rings?.report ?? null; }, get trial() { return trial?.report ?? null; }, get delivery() { return delivery?.report ?? null; }, get heist() { return heist?.hookState ?? null; }, get donuts() { return donuts?.report ?? null; }, get witnesses() { return witnessLab?.state ?? null; }, get knallen() { return knallenLab?.report ?? null; }, get crews() { return crews?.report ?? null; }, get bassBoxSeat() { return crews ? { near: !!crews.boxNear(), on: crews.onBox, fired: crews.yourFired, mode: crews.yourMode, shots: crews.yourShots } : null; }, character, get conny() { return conny?.report ?? null; }, get lillebror() { return lillebror?.report ?? null; }, get cloak() { return cloak?.report ?? null; }, worn: { ...worn }, get kaparen() { return kaparen ? player.mesh === kaparen : null; }, get standIn() { return standIn?.standingIn ?? null; }, webgpu: gpu.backend, get sound() { return { ...sounds.state, walls: wallsNow, ambience: ambienceSound.state, steps: stepSound.heard, otherCars: otherCarsSound.state, sirens: sirenSound.state, honking: hornSound.isHonking, horn: hornSound.lastSounded, ownEngine: engineSound.isPlaying, music: music.state, placedMusic: placedMusic.state, bassBoxes: bassBoxes.count }; }, get stars() { return wanted.stars; }, get roadblocks() { return wanted.blocks; }, get cats() { return cats.length; }, get ownCat() { return !!colony.owned; }, get catWand() { const w = colony.wand; return w ? { catches: w.catches, pouncing: !!w.landing, catM: Math.hypot(w.cat.x - player.x, w.cat.z - player.z) } : null; }, get catPet() { const p = colony.petting; return p ? { move: p.move, landed: p.landed } : null; }, get displayCar() { return displayCar; }, lift: yard.workshop?.bay ?? null,
  vehicleVisuals: { state: c => vehicleVisuals.state(meshed(c)) }, crackShown: c => carDamage.crackShown(meshed(c)), bodyMotion: { state: c => liveRapierDrive()?.tiltOf(c) ?? bodyMotion.state(meshed(c)) }, skyDome, street, debugStreetscape: DEBUG_STREETSCAPE, bridges: { index: bridges, draw: bridgeMeshes, groundAt }, furniture, vegetation, gardens, water: { bodies: waterBodies, surface: waterLook.surface, props: waterLook.props, shore, terrainTriangles: terrainMesh.triangles, refinedCells: heightfield.refinedCells, buildMs: waterCutMs + waterMeshMs, inWater, hAt }, debugFurniture: DEBUG_FURNITURE, plots, debugPlots: DEBUG_PLOTS, nearestCar,
  get kr() { return wallet.kr; }, get banknotes() { return banknotes.live; }, get confetti() { return confetti.live; }, get devcon() { return devcon.isOpen; }, build: __BUILD__, get fps() { return !!debugOverlay?.shown; }, perf: { get sections() { return perf.sections; }, get stepsPerFrame() { return perf.stepsPerFrame; } }, day: { get hour() { return hourOf(dayClock); }, get night() { return dayClock.night; }, get sunLight() { return sky.sun; } }, get kioskKeeper() { return { look: kioskShutter.frontOpen ? KioskKeeperId.DAY : null, shutterDown: kioskShutter.downShare, backHatch: kioskBack.openShare }; }, get slotMachine() { return slotMachine.isOpen ? slotMachine.state : null; }, pant: { get cansLying() { return cansLying(canField); }, get cansCarried() { return countOf(game.inventory, TOMBURK.id); }, get open() { return pantmaskin.open; }, get feeding() { return isFeeding(pantmaskin.run); }, get owedKr() { return owedKr(pantmaskin.run); } }, skroten: { get open() { return skrotenOpen(); }, get gateClosedShare() { return skrotenGate.closedShare; }, owner: yardOwner.owner }, get moose() { return moose.moose; }, dog: yardDog.dog, lights: { mode: lightsMode, get dark() { return dark; }, get glow() { return carGlow.count; }, get windows() { return litWindows.count; }, get windowsShown() { return litWindows.shown; }, get windowCones() { return windowSpill.count; }, get signsLit() { return !!signMeshes?.lit; }, get stationsLit() { return stationMeshes.lit; }, beams: { get front() { return carBeams.front; }, get rear() { return carBeams.rear; } }, get headlight() { return carHeadlight.on; }, street: streetLamps }, sunStreaks, filmGrade });
// ---------- a Start tap kept while loading starts the game, last: a link's console lines (runLinkLines) may name any part of the setup above, the lab experiments' included, which don't exist before their lines have run ----------
if (startTap) { startGame(startTap); sounds.unlock(); runLinkLines(); }   // sound may start from the kept tap if it was recent enough for the browser; the next click starts it otherwise
})().catch(err => { if (showSetupFailure(err)) stopJokes(); throw err; });
