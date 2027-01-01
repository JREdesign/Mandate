import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { geoGraticule10, geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { Feature, Geometry } from 'geojson';
import { Compass, Minus, Plus } from 'lucide-react';
import { GameState, MapCity, MapRegionMeta, Nation } from '../game/types';
import { NationFlag, RegionFlag } from './NationFlag';
import { CityMarkers, placeCityMarkers } from './CityMarkers';
import { CompanyMapMarkers, PhysicalMapMarkers } from './PhysicalMapLayers';
import { PersonalPropertyMarkers } from './PersonalPropertyMarkers';
import { mapMarkerBuckets } from '../game/mapMarkerGroups';
import type { PersonalPropertyMarker } from '../game/estate/types';
import type { Company } from '../game/enterprises/types';
import type { ConstructionState } from '../game/construction';
import { coordinates, distanceKm, isCorridor, transportNetwork, type TransportPoint } from '../game/transportInfrastructure';
import { groundPoint, type RouteOptions, type TransportGeography } from '../game/transportGeography';
import { snapRouteCursor, type RouteCursor, type RouteEditor } from './routeEditing';
import { TransportMarkers, TransportRouteChoices, TransportRoutes } from './TransportMapLayers';
import { placeInfrastructureMarkers, routesAtPoint, type MapInfrastructureTarget,
  type ProjectedInfrastructureMarker, type ProjectedRoute } from './transportMapGeometry';
import { groupPhysicalPoints, physicalMapPoints, type MapLayers } from '../game/resources/mapLayers';
import { thematicExplanation, thematicPeriodLabel, type ThematicMapView } from '../game/thematicLayers';
import type { PhysicalTarget, ResourceProfile } from '../game/resources/types';
import {
  computeIdealZoomForRegion,
  getRegionControllerId,
  isCityVisibleOnMap,
  loadProvinceLayer,
  MAX_MAP_ZOOM,
  PROVINCE_DETAIL_ZOOM,
  REGION_DETAIL_ZOOM,
  type ProvinceLayer,
  LoadedWorldAtlas,
  RawRegionProps,
} from '../game/regions';

export interface MapFocusTarget {
  lon: number;
  lat: number;
  zoom?: number;
  seq: number;
}

export interface WorldMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetCamera: () => void;
  jumpToRegion: (region: MapRegionMeta) => void;
  jumpToCity: (city: MapCity) => void;
}

interface WorldMapProps {
  atlas: LoadedWorldAtlas | null;
  nations: Record<string, Nation>;
  regionControllers: Record<string, string>;
  playerNationId: string;
  selectedNationId: string | null;
  selectedRegionId: string | null;
  selectedCityId: string | null;
  focusTarget: MapFocusTarget | null;
  showRegionBorders: boolean;
  layers: MapLayers;
  theme?: ThematicMapView;
  resourceProfile?: ResourceProfile;
  companies?: readonly Company[];
  onSelectCompany?: (id: string) => void;
  personalProperties?: readonly PersonalPropertyMarker[];
  onSelectPersonalProperty?: (id: string) => void;
  selectedPhysical?: PhysicalTarget;
  selectedTransportId?: string;
  isTitleMode: boolean;
  onZoomChange?: (zoom: number) => void;
  onSelectRegion?: (region: MapRegionMeta | null, zoom: number) => void;
  onSelectCity: (city: MapCity | null) => void;
  onConstructionPoint?: (region: MapRegionMeta | null, point: [number, number], coastal: boolean) => void;
  construction?: ConstructionState;
  constructionDraft: TransportPoint[];
  routeEditing?: {
    editor: RouteEditor;
    state: GameState;
    options: RouteOptions;
    geography: TransportGeography;
  };
  onSelectPhysical: (target: PhysicalTarget) => void;
  onSelectInfrastructure: (target: MapInfrastructureTarget) => void;
}

interface ProjectedRegionItem {
  meta: MapRegionMeta;
  pathD: string;
  path2D: Path2D | null;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  px: number;
  py: number;
}

interface ProjectedProvinceGroup {
  items: ProjectedRegionItem[];
  border: Path2D | null;
}

const MAP_WIDTH = 1040;
const MAP_HEIGHT = 560;
const MIN_ZOOM = 0.9;

function clampPan(panX: number, panY: number, zoom: number): { x: number; y: number } {
  const maxPanX = MAP_WIDTH * 0.56 * zoom;
  const maxPanY = MAP_HEIGHT * 0.56 * zoom;
  return {
    x: Math.max(-maxPanX, Math.min(maxPanX, panX)),
    y: Math.max(-maxPanY, Math.min(maxPanY, panY)),
  };
}

export const WorldMap = forwardRef<WorldMapHandle, WorldMapProps>(function WorldMap(
  {
    atlas,
    nations,
    regionControllers,
    playerNationId,
    selectedNationId,
    selectedRegionId,
    selectedCityId,
    focusTarget,
    showRegionBorders,
    layers,
    theme,
    resourceProfile,
    companies,
    onSelectCompany,
    personalProperties,
    onSelectPersonalProperty,
    selectedPhysical,
    selectedTransportId,
    isTitleMode,
    onZoomChange,
    onSelectRegion,
    onSelectCity,
    onConstructionPoint,
    construction,
    constructionDraft,
    routeEditing,
    onSelectPhysical,
    onSelectInfrastructure,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  const [viewportSize, setViewportSize] = useState({ w: 1040, h: 640 });
  const [zoom, setZoom] = useState(isTitleMode ? 1.08 : 1.18);
  const regionLevel = !isTitleMode && zoom >= REGION_DETAIL_ZOOM;
  const [pan, setPan] = useState({ x: isTitleMode ? 120 : 0, y: 8 });
  const [isDragging, setIsDragging] = useState(false);
  const [routeCursor, setRouteCursor] = useState<RouteCursor>();
  const placing = !!onConstructionPoint || !!routeEditing;
  useEffect(() => {
    if (!routeEditing) setRouteCursor(undefined);
  }, [!!routeEditing]);
  const [provinceLayers, setProvinceLayers] = useState<Record<string, ProvinceLayer>>({});

  const [hovered, setHovered] = useState<{
    regionId: string;
    x: number;
    y: number;
  } | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
    moved: false,
  });

  // Notify parent whenever zoom level updates (drives top bar readout)
  useEffect(() => {
    onZoomChange?.(zoom);
  }, [zoom, onZoomChange]);

  // Track container dimensions cleanly for razor-sharp HiDPI Canvas rendering
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize((prev) =>
          Math.abs(prev.w - rect.width) < 1 && Math.abs(prev.h - rect.height) < 1
            ? prev
            : { w: rect.width, h: rect.height }
        );
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Lazily initialize offscreen hit-test context
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const hitCanvas = document.createElement('canvas');
    hitCanvas.width = 1;
    hitCanvas.height = 1;
    hitCtxRef.current = hitCanvas.getContext('2d');
  }, []);

  // Projection & base graticule/sphere Path2D
  const { projection, pathGen, graticulePath2D, spherePath2D } = useMemo(() => {
    const proj = geoNaturalEarth1()
      .scale(192)
      .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 16]);
    const pg = geoPath(proj);
    const gratD = pg(geoGraticule10()) ?? '';
    const sphD = pg({ type: 'Sphere' }) ?? '';
    return {
      projection: proj,
      pathGen: pg,
      graticulePath2D: typeof Path2D !== 'undefined' && gratD ? new Path2D(gratD) : null,
      spherePath2D: typeof Path2D !== 'undefined' && sphD ? new Path2D(sphD) : null,
    };
  }, []);
  const projectArc = useCallback((vertices: TransportPoint[]) => vertices.flatMap((vertex, index) => {
    if (index === 0) return [projection(coordinates(vertex))];
    const previous = vertices[index - 1];
    const interpolate = geoInterpolate(coordinates(previous), coordinates(vertex));
    const steps = Math.max(1, Math.ceil(distanceKm(previous, vertex) / 12));
    return Array.from({ length: steps }, (_, step) => projection(interpolate((step + 1) / steps)));
  }).filter((xy): xy is [number, number] => !!xy), [projection]);
  const drawArc = (vertices: TransportPoint[]) => projectArc(vertices).map(xy => xy.join(',')).join(' ');

  const projectRegion = useCallback((shape: Feature<Geometry>, meta: MapRegionMeta): ProjectedRegionItem | null => {
    const point = projection([meta.lon, meta.lat]);
    if (meta.mapPoint && point) {
      const [px, py] = point;
      return { meta, px, py, pathD: '', path2D: null, minX: px, minY: py, maxX: px, maxY: py };
    }
    const pathD = pathGen(shape);
    if (!pathD) return null;
    const [[minX, minY], [maxX, maxY]] = pathGen.bounds(shape);
    return {
      meta,
      pathD,
      path2D: typeof Path2D !== 'undefined' ? new Path2D(pathD) : null,
      minX: Number.isFinite(minX) ? minX : 0,
      minY: Number.isFinite(minY) ? minY : 0,
      maxX: Number.isFinite(maxX) ? maxX : MAP_WIDTH,
      maxY: Number.isFinite(maxY) ? maxY : MAP_HEIGHT,
      px: point?.[0] ?? MAP_WIDTH / 2,
      py: point?.[1] ?? MAP_HEIGHT / 2,
    };
  }, [pathGen, projection]);

  // Keep the first-level map projected and project provinces only as their regions enter view.
  const { projectedRegions, projectedById } = useMemo(() => {
    if (!atlas) {
      return {
        projectedRegions: [] as ProjectedRegionItem[],
        projectedById: {} as Record<string, ProjectedRegionItem>,
      };
    }
    const fc = feature(atlas.topology, atlas.topology.objects.regions);
    const items: ProjectedRegionItem[] = [];
    const byId: Record<string, ProjectedRegionItem> = {};

    for (const f of fc.features as Array<Feature<Geometry, RawRegionProps>>) {
      const id = f.properties?.id;
      if (!id) continue;
      const meta = atlas.regionsById[id];
      if (!meta) continue;
      const item = projectRegion(f, meta);
      if (!item) continue;
      items.push(item);
      byId[id] = item;
    }

    return { projectedRegions: items, projectedById: byId };
  }, [atlas, projectRegion]);

  // Dynamic seam-free TopoJSON mesh borders
  const { internalRegionMesh2D, smallDivisionMesh2D, sovereignBorderMesh2D, playerBorderMesh2D } = useMemo(() => {
    if (!atlas || typeof Path2D === 'undefined') {
      return {
        internalRegionMesh2D: null as Path2D | null,
        smallDivisionMesh2D: null as Path2D | null,
        sovereignBorderMesh2D: null as Path2D | null,
        playerBorderMesh2D: null as Path2D | null,
      };
    }
    const obj = atlas.topology.objects.regions;
    const ctrlOf = (geom: { properties?: unknown } | undefined): string => {
      const p = geom?.properties as Partial<RawRegionProps> | undefined;
      if (!p || !p.id || !p.n) return '';
      return getRegionControllerId({ id: p.id, nationId: p.n }, regionControllers, nations);
    };
    const isSmallDivision = (geometry: { properties?: unknown }) => {
      const nationId = (geometry.properties as Partial<RawRegionProps> | undefined)?.n;
      return !!nationId && atlas.smallNationIds.has(nationId);
    };

    const internalD =
      pathGen(
        mesh(atlas.topology, obj, (a, b) => a !== b && !isSmallDivision(a) && !isSmallDivision(b) && ctrlOf(a) === ctrlOf(b))
      ) ?? '';
    const smallDivisionD = pathGen(mesh(atlas.topology, obj, (a, b) =>
      a !== b && isSmallDivision(a) && isSmallDivision(b) && ctrlOf(a) === ctrlOf(b))) ?? '';
    const sovereignD =
      pathGen(
        mesh(atlas.topology, obj, (a, b) => {
          if (a === b) return true;
          return ctrlOf(a) !== ctrlOf(b);
        })
      ) ?? '';
    const playerD =
      pathGen(
        mesh(atlas.topology, obj, (a, b) => {
          const aPlayer = ctrlOf(a) === playerNationId;
          if (a === b) return aPlayer;
          const bPlayer = ctrlOf(b) === playerNationId;
          return aPlayer !== bPlayer;
        })
      ) ?? '';

    return {
      internalRegionMesh2D: internalD ? new Path2D(internalD) : null,
      smallDivisionMesh2D: smallDivisionD ? new Path2D(smallDivisionD) : null,
      sovereignBorderMesh2D: sovereignD ? new Path2D(sovereignD) : null,
      playerBorderMesh2D: playerD ? new Path2D(playerD) : null,
    };
  }, [atlas, nations, regionControllers, playerNationId, pathGen]);

  // Selected sovereign outer border mesh
  const selectedNationBorder2D = useMemo(() => {
    if (!atlas || !selectedNationId || typeof Path2D === 'undefined') return null;
    const obj = atlas.topology.objects.regions;
    const ctrlOf = (geom: { properties?: unknown } | undefined): string => {
      const p = geom?.properties as Partial<RawRegionProps> | undefined;
      if (!p || !p.id || !p.n) return '';
      return getRegionControllerId({ id: p.id, nationId: p.n }, regionControllers, nations);
    };
    const selD =
      pathGen(
        mesh(atlas.topology, obj, (a, b) => {
          const aSel = ctrlOf(a) === selectedNationId;
          if (a === b) return aSel;
          const bSel = ctrlOf(b) === selectedNationId;
          return aSel !== bSel;
        })
      ) ?? '';
    return selD ? new Path2D(selD) : null;
  }, [atlas, selectedNationId, regionControllers, nations, pathGen]);

  useEffect(() => {
    setZoom(isTitleMode ? 1.08 : 1.18);
    setPan({ x: isTitleMode ? 120 : 0, y: 8 });
  }, [isTitleMode]);

  const centerCameraAt = useCallback((lon: number, lat: number, requestedZoom: number) => {
    const projected = projection([lon, lat]);
    if (!projected) return;
    const targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_MAP_ZOOM, requestedZoom));
    const [px, py] = projected;
    const nextPan = clampPan(
      -(px - MAP_WIDTH / 2) * targetZoom,
      -(py - MAP_HEIGHT / 2) * targetZoom,
      targetZoom
    );
    setZoom(targetZoom);
    setPan(nextPan);
  }, [projection]);

  // Fly camera to focused coordinate & zoom
  useEffect(() => {
    if (focusTarget) centerCameraAt(focusTarget.lon, focusTarget.lat, focusTarget.zoom ?? 8);
  }, [centerCameraAt, focusTarget]);

  const clientToSvgCoords = useCallback((clientX: number, clientY: number): [number, number] | null => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const scale = Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
    const renderedW = MAP_WIDTH * scale;
    const renderedH = MAP_HEIGHT * scale;
    const offsetX = rect.left + (rect.width - renderedW) / 2;
    const offsetY = rect.top + (rect.height - renderedH) / 2;
    return [(clientX - offsetX) / scale, (clientY - offsetY) / scale];
  }, []);

  const zoomTowardPoint = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      setZoom((prevZoom) => {
        const nextZoom = Math.max(
          MIN_ZOOM,
          Math.min(MAX_MAP_ZOOM, Number((prevZoom * factor).toFixed(2)))
        );
        if (nextZoom === prevZoom) return prevZoom;

        const ratio = nextZoom / prevZoom;
        const svgPt =
          clientX !== undefined && clientY !== undefined
            ? clientToSvgCoords(clientX, clientY)
            : [MAP_WIDTH / 2, MAP_HEIGHT / 2];

        if (svgPt) {
          const cx = svgPt[0] - MAP_WIDTH / 2;
          const cy = svgPt[1] - MAP_HEIGHT / 2;
          setPan((prevPan) =>
            clampPan(cx - (cx - prevPan.x) * ratio, cy - (cy - prevPan.y) * ratio, nextZoom)
          );
        }
        return nextZoom;
      });
    },
    [clientToSvgCoords]
  );

  const resetCamera = useCallback(() => {
    setZoom(isTitleMode ? 1.08 : 1.18);
    setPan({ x: isTitleMode ? 120 : 0, y: 8 });
  }, [isTitleMode]);

  const jumpToRegion = useCallback(
    (region: MapRegionMeta) => {
      const zoomForSize = Math.max(REGION_DETAIL_ZOOM, computeIdealZoomForRegion(region.span));
      centerCameraAt(region.lon, region.lat, zoomForSize);
      onSelectRegion?.(region, zoomForSize);
    },
    [centerCameraAt, onSelectRegion]
  );

  const jumpToCity = useCallback((city: MapCity) => {
    centerCameraAt(city.lon, city.lat, Math.max(zoom, 18));
    onSelectCity(city);
  }, [centerCameraAt, onSelectCity, zoom]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomTowardPoint(1.6),
      zoomOut: () => zoomTowardPoint(0.625),
      resetCamera,
      jumpToRegion,
      jumpToCity,
    }),
    [zoomTowardPoint, resetCamera, jumpToRegion, jumpToCity]
  );

  // Shared exact camera viewBox (keeps Canvas 2D and SVG overlay pixel-locked at 1x–160x)
  const vbW = MAP_WIDTH / zoom;
  const vbH = MAP_HEIGHT / zoom;
  const vbX = MAP_WIDTH / 2 - (MAP_WIDTH / 2 + pan.x) / zoom;
  const vbY = MAP_HEIGHT / 2 - (MAP_HEIGHT / 2 + pan.y) / zoom;
  const scale = Math.min(viewportSize.w / vbW, viewportSize.h / vbH);
  const offsetX = (viewportSize.w - vbW * scale) / 2 - vbX * scale;
  const offsetY = (viewportSize.h - vbH * scale) / 2 - vbY * scale;

  const visibleRegions = useMemo(() => {
    const minX = -offsetX / scale;
    const minY = -offsetY / scale;
    const maxX = (viewportSize.w - offsetX) / scale;
    const maxY = (viewportSize.h - offsetY) / scale;
    return projectedRegions.filter(item => item.maxX >= minX && item.minX <= maxX && item.maxY >= minY && item.minY <= maxY);
  }, [projectedRegions, offsetX, offsetY, scale, viewportSize]);

  const occupiedParentIds = useMemo(() => {
    const ids = new Set<string>();
    for (const id of Object.keys(regionControllers)) {
      const parent = atlas?.regionsById[id]?.parentRegionId;
      if (parent) ids.add(parent);
    }
    return ids;
  }, [atlas, regionControllers]);

  const provinceDetail = !isTitleMode && zoom >= PROVINCE_DETAIL_ZOOM;
  const detailedRegions = useMemo(() => isTitleMode ? [] : visibleRegions.filter(({ meta }) =>
    atlas?.provincesByRegionId[meta.id] && (provinceDetail || occupiedParentIds.has(meta.id))),
  [atlas, isTitleMode, occupiedParentIds, provinceDetail, visibleRegions]);
  const detailedNations = [...new Set(detailedRegions.map(item => item.meta.nationId))].sort().join(',');

  useEffect(() => {
    if (!detailedNations) return;
    let active = true;
    for (const nationId of detailedNations.split(',')) {
      loadProvinceLayer(nationId)
        .then(layer => {
          if (active) setProvinceLayers(previous => previous[nationId] ? previous : { ...previous, [nationId]: layer });
        })
        .catch(error => {
          if (active) console.error(`No se pudieron cargar las provincias de ${nationId}`, error);
        });
    }
    return () => { active = false; };
  }, [detailedNations]);

  const provinceProjectionCache = useMemo(() => new Map<string, ProjectedProvinceGroup>(), [atlas, projectRegion]);
  const provinceGroups = useMemo(() => {
    const groups = new Map<string, ProjectedProvinceGroup>();
    for (const { meta: parent } of detailedRegions) {
      const layer = provinceLayers[parent.nationId];
      const shapes = layer?.shapesByRegionId[parent.id];
      if (!atlas || !shapes?.length) continue;

      let group = provinceProjectionCache.get(parent.id);
      if (!group) {
        const items: ProjectedRegionItem[] = [];
        for (const shape of shapes) {
          const meta = shape.properties && atlas.regionsById[shape.properties.id];
          const projected = meta && projectRegion(feature(layer.topology, shape) as Feature<Geometry>, meta);
          if (projected) items.push(projected);
        }
        const borderD = pathGen(mesh(layer.topology, { type: 'GeometryCollection', geometries: shapes }, (a, b) => a !== b));
        group = { items, border: borderD && typeof Path2D !== 'undefined' ? new Path2D(borderD) : null };
        provinceProjectionCache.set(parent.id, group);
      }

      groups.set(parent.id, group);
    }
    return groups;
  }, [atlas, detailedRegions, pathGen, projectRegion, provinceLayers, provinceProjectionCache]);

  const cityPoints = useMemo(() => {
    if (!atlas || isTitleMode) return [];
    const territory = { nations, regionControllers, playerNationId };
    return atlas.cities.flatMap(city => {
      if (city.capitalOfNationId ? !layers.capitals : !layers.cities) return [];
      if (!isCityVisibleOnMap(city, atlas, territory)) return [];
      if (!city.capitalOfNationId && city.size === 'pequeña' && zoom < 12 && city.id !== selectedCityId) return [];
      const point = projection([city.lon, city.lat]);
      return point ? [{ city, x: point[0] * scale + offsetX, y: point[1] * scale + offsetY }] : [];
    });
  }, [atlas, isTitleMode, nations, regionControllers, playerNationId, projection, offsetX, offsetY, scale, zoom,
    selectedCityId, layers.capitals, layers.cities]);
  const cityMarkers = useMemo(() => placeCityMarkers(cityPoints, viewportSize, selectedCityId), [cityPoints, viewportSize, selectedCityId]);
  const physicalMarkers = useMemo(() => {
    if (!resourceProfile || !atlas || isTitleMode) return [];
    const points = physicalMapPoints(resourceProfile, layers, zoom).flatMap(point => {
      const xy = projection([point.lon, point.lat]);
      return xy ? [{ ...point, x: xy[0] * scale + offsetX, y: xy[1] * scale + offsetY }] : [];
    });
    return groupPhysicalPoints(points, viewportSize, zoom);
  }, [resourceProfile, atlas, isTitleMode, layers, zoom, projection, scale, offsetX, offsetY, viewportSize]);
  const propertyGroups = useMemo(() => {
    if (!atlas || isTitleMode || !layers.properties || !personalProperties?.length) return [];
    const points = personalProperties.flatMap(point => {
      const xy = projection([point.lon, point.lat]);
      return xy ? [{ ...point, x: xy[0] * scale + offsetX, y: xy[1] * scale + offsetY }] : [];
    });
    return mapMarkerBuckets(points, viewportSize, 30);
  }, [atlas, isTitleMode, layers.properties, personalProperties, projection, scale, offsetX, offsetY, viewportSize]);

  const [routeChoices, setRouteChoices] = useState<{ x: number; y: number; keys: string[] }>();
  const regionalTransport = useMemo(() => transportNetwork(construction?.transport), [construction?.transport]);
  const showTransport = !isTitleMode && !!resourceProfile && zoom >= 3.8;
  const transportMap = useMemo(() => {
    const routes: ProjectedRoute[] = [];
    const points: ProjectedInfrastructureMarker[] = [];
    const addMarker = (target: MapInfrastructureTarget, name: string, mode: ProjectedInfrastructureMarker['mode'],
      location: { lon: number; lat: number }, inactive?: boolean) => {
      const xy = projection(coordinates(location));
      if (xy) points.push({ key: target.kind + '/' + target.id, target, name, mode, x: xy[0], y: xy[1], inactive });
    };
    if (showTransport) for (const asset of regionalTransport) {
      const markerKind = asset.kind === 'puerto-petrolero' ? 'puerto' : asset.kind;
      if (!layers[markerKind] || asset.status === 'cerrada' || !asset.points.length) continue;
      const target = { kind: 'transport' as const, id: asset.id };
      const inactive = asset.status === 'inactiva';
      if (isCorridor(asset.kind)) {
        routes.push({ key: 'transport/' + asset.id, target, name: asset.name, mode: asset.kind, line: projectArc(asset.points), inactive });
      } else {
        addMarker(target, asset.name, markerKind as 'puerto' | 'aeropuerto', asset.points[0], inactive);
      }
    }
    if (showTransport && layers.works) for (const project of construction?.projects ?? []) {
      if (project.status === 'finalizado' || project.status === 'cancelado') continue;
      if (project.ministry === 'transporte' && project.aggregate || project.ministry === 'economia') continue;
      const target = { kind: 'project' as const, id: project.id };
      const inactive = project.status === 'suspendido';
      if (project.ministry === 'transporte' && project.asset && isCorridor(project.asset.kind)) {
        routes.push({ key: 'project/' + project.id, target, name: project.name, mode: 'works', line: projectArc(project.asset.points), inactive });
      } else {
        if (project.location) addMarker(target, project.name, 'works', project.location, inactive);
      }
    }
    if (showTransport && layers.economicSites) for (const project of construction?.projects ?? []) {
      if (project.ministry !== 'economia' || !project.economySite || !project.location || project.status === 'cancelado') continue;
      if (project.status !== 'finalizado' && !layers.works) continue;
      addMarker({ kind: 'project', id: project.id }, project.name, project.status === 'finalizado' ? 'economicSites' : 'works',
        project.location, project.status === 'suspendido');
    }
    return { routes, points };
  }, [showTransport, layers, regionalTransport, construction?.projects, projection, projectArc]);
  const visibleRoutes = useMemo(() => transportMap.routes.filter(({ line }) => {
    const bounds = line.reduce(([minX, minY, maxX, maxY], [x, y]) =>
      [Math.min(minX, x), Math.min(minY, y), Math.max(maxX, x), Math.max(maxY, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    return bounds[2] * scale + offsetX >= 0 && bounds[3] * scale + offsetY >= 0
      && bounds[0] * scale + offsetX <= viewportSize.w && bounds[1] * scale + offsetY <= viewportSize.h;
  }), [transportMap.routes, scale, offsetX, offsetY, viewportSize]);
  const visibleTerminalMarkers = useMemo(() => placeInfrastructureMarkers(transportMap.points.map(point => ({
    ...point, x: point.x * scale + offsetX, y: point.y * scale + offsetY,
  })), [
    ...cityMarkers.map(({ x, y, diameter }) => ({ x, y, radius: diameter / 2 })),
    ...physicalMarkers.map(({ x, y, points }) => ({ x, y, radius: points[0].target.kind === 'deposit' ? 16 : 12 })),
  ], viewportSize), [transportMap.points, cityMarkers, physicalMarkers, scale, offsetX, offsetY, viewportSize]);
  const companyMarkers = useMemo(() => {
    if (!layers.companies || !companies || isTitleMode || zoom < 3.8) return [];
    return companies.flatMap(company => {
      const { lon, lat, locality } = company.headquarters;
      const xy = projection([lon, lat]);
      return xy ? [{ id: company.id, name: company.name, locality, x: xy[0] * scale + offsetX, y: xy[1] * scale + offsetY }] : [];
    });
  }, [layers.companies, companies, isTitleMode, zoom, projection, scale, offsetX, offsetY]);
  const selectedTransport = selectedTransportId ? { kind: 'transport' as const, id: selectedTransportId } : undefined;
  const selectInfrastructure = (target: MapInfrastructureTarget) => {
    setRouteChoices(undefined);
    setHovered(null);
    onSelectInfrastructure(target);
  };
  const draftPoints = constructionDraft.flatMap(point => {
    const xy = projection([point.lon, point.lat]);
    return xy ? [xy] : [];
  });

  const internalBorderOpacity = !showRegionBorders
    ? 0
    : zoom >= 20
    ? 0.62
    : zoom >= 5
    ? 0.48
    : zoom >= 2
    ? 0.34
    : 0.2;

  // High-speed HiDPI Canvas 2D renderer with viewport frustum culling (<10ms per frame even at 160x)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = Math.max(1, viewportSize.w);
    const ch = Math.max(1, viewportSize.h);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cw * dpr);
    const targetH = Math.round(ch * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#111820';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 1. Ocean Sphere with deep cartographic vignette
    if (spherePath2D) {
      const grad = ctx.createRadialGradient(
        MAP_WIDTH * 0.5,
        MAP_HEIGHT * 0.46,
        20,
        MAP_WIDTH * 0.5,
        MAP_HEIGHT * 0.46,
        MAP_WIDTH * 0.62
      );
      grad.addColorStop(0, '#1d2730');
      grad.addColorStop(0.7, '#151d25');
      grad.addColorStop(1, '#111820');
      ctx.fillStyle = grad;
      ctx.fill(spherePath2D);
      ctx.strokeStyle = '#3a454e';
      ctx.lineWidth = 0.9 / scale;
      ctx.stroke(spherePath2D);
    }

    // 2. Cartographic Graticule
    if (graticulePath2D) {
      ctx.strokeStyle = 'rgba(58, 69, 78, 0.5)';
      ctx.lineWidth = 0.5 / scale;
      ctx.stroke(graticulePath2D);
    }

    // 3. Frustum-culled Regional Territory Fills
    for (const item of visibleRegions) {
      const controllerId = getRegionControllerId(item.meta, regionControllers, nations);
      const isPlayerRegion = controllerId === playerNationId;
      const sovereign = nations[controllerId];
      const fill = theme?.regions[item.meta.id]?.color ?? theme?.nations?.[controllerId]?.color ?? sovereign?.color ?? '#1c2b3a';

      ctx.globalAlpha = isPlayerRegion ? 0.94 : 0.87;
      ctx.fillStyle = fill;
      if (item.path2D) {
        ctx.fill(item.path2D);
        if (!isTitleMode && selectedNationId === controllerId) {
          ctx.fillStyle = '#f7ddb033';
          ctx.fill(item.path2D);
        }
      } else if (item.meta.mapPoint) {
        ctx.beginPath();
        ctx.arc(item.px, item.py, 2.4 / scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Clip the detailed layer to the existing first-level map, keeping the global coastline consistent.
    for (const [regionId, group] of provinceGroups) {
      const parent = projectedById[regionId];
      if (!parent?.path2D) continue;
      ctx.save();
      ctx.clip(parent.path2D);
      const parentController = getRegionControllerId(parent.meta, regionControllers, nations);
      if (occupiedParentIds.has(regionId)) {
        for (const item of group.items) {
          const controller = getRegionControllerId(item.meta, regionControllers, nations);
          if (item.path2D && controller !== parentController) {
            ctx.fillStyle = theme?.regions[regionId]?.color ?? theme?.nations?.[controller]?.color ?? nations[controller]?.color ?? '#1c2b3a';
            ctx.fill(item.path2D);
          }
        }
      }
      if (group.border && provinceDetail && showRegionBorders) {
        ctx.strokeStyle = 'rgba(8, 18, 30, .67)';
        ctx.lineWidth = .55 / scale;
        ctx.setLineDash([2.4 / scale, 2 / scale]);
        ctx.stroke(group.border);
      }
      ctx.restore();
    }

    if (smallDivisionMesh2D && showRegionBorders && regionLevel) {
      ctx.save();
      ctx.strokeStyle = 'rgba(8, 18, 30, .67)';
      ctx.lineWidth = .55 / scale;
      ctx.setLineDash([2.4 / scale, 2 / scale]);
      ctx.stroke(smallDivisionMesh2D);
      ctx.restore();
    }

    // 4. Internal Sub-National Regional Borders
    if (internalRegionMesh2D && internalBorderOpacity > 0) {
      ctx.strokeStyle = `rgba(10, 20, 32, ${internalBorderOpacity})`;
      ctx.lineWidth = 0.65 / scale;
      ctx.stroke(internalRegionMesh2D);
    }

    // 5. International Sovereign Frontiers
    if (sovereignBorderMesh2D) {
      ctx.strokeStyle = '#071019';
      ctx.lineWidth = 1.15 / scale;
      ctx.stroke(sovereignBorderMesh2D);
    }

    // 6. Player territory outline (includes Ceuta, Melilla, islands)
    if (playerBorderMesh2D) {
      ctx.strokeStyle = '#b6a486';
      ctx.lineWidth = 1.55 / scale;
      ctx.stroke(playerBorderMesh2D);
    }

    // 7. Selected sovereign outline
    if (selectedNationBorder2D && (!isTitleMode || selectedNationId !== playerNationId)) {
      ctx.strokeStyle = '#f5dfb3';
      ctx.lineWidth = 1.45 / scale;
      ctx.stroke(selectedNationBorder2D);
    }

    ctx.restore();
  }, [
    viewportSize,
    offsetX,
    offsetY,
    scale,
    spherePath2D,
    graticulePath2D,
    visibleRegions,
    provinceGroups,
    provinceDetail,
    occupiedParentIds,
    projectedById,
    showRegionBorders,
    smallDivisionMesh2D,
    zoom,
    isTitleMode,
    regionLevel,
    nations,
    regionControllers,
    playerNationId,
    selectedNationId,
    internalRegionMesh2D,
    internalBorderOpacity,
    sovereignBorderMesh2D,
    playerBorderMesh2D,
    selectedNationBorder2D,
    theme,
  ]);

  const clientToMapCoords = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const container = containerRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const scale = Math.min(rect.width / vbW, rect.height / vbH);
      const offsetX = (rect.width - vbW * scale) / 2 - vbX * scale;
      const offsetY = (rect.height - vbH * scale) / 2 - vbY * scale;
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      return [(localX - offsetX) / scale, (localY - offsetY) / scale];
    },
    [vbX, vbY, vbW, vbH]
  );

  const findRegionAtClientPoint = useCallback(
    (clientX: number, clientY: number): ProjectedRegionItem | null => {
      const hitCtx = hitCtxRef.current;
      if (!hitCtx || projectedRegions.length === 0) return null;
      const mapPt = clientToMapCoords(clientX, clientY);
      if (!mapPt) return null;
      const [mx, my] = mapPt;

      let best: ProjectedRegionItem | null = null;
      let nearestPoint: ProjectedRegionItem | null = null;
      let pointDistance = 5 / scale;
      for (const item of visibleRegions) {
        if (item.meta.mapPoint) {
          const distance = Math.hypot(mx - item.px, my - item.py);
          if (distance < pointDistance) {
            nearestPoint = item;
            pointDistance = distance;
          }
          continue;
        }
        if (!item.path2D) continue;
        if (mx < item.minX || mx > item.maxX || my < item.minY || my > item.maxY) continue;
        if (hitCtx.isPointInPath(item.path2D, mx, my)) {
          if (!best || item.meta.span < best.meta.span) {
            best = item;
          }
        }
      }
      return best ?? nearestPoint;
    },
    [clientToMapCoords, scale, visibleRegions]
  );

  const handleWheel = (e: React.WheelEvent) => {
    if ((e.target as Element | null)?.closest('[data-map-ui="true"]')) return;
    e.preventDefault();
    setRouteChoices(undefined);
    const factor = e.deltaY < 0 ? 1.3 : 0.77;
    zoomTowardPoint(factor, e.clientX, e.clientY);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (dragStartRef.current.moved || (e.target as Element | null)?.closest('[data-map-ui="true"]')) return;
    zoomTowardPoint(2.1, e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as Element | null)?.closest('[data-map-ui="true"]')) return;
    setRouteChoices(undefined);
    if (routeEditing) e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const resolveRouteCursor = (x: number, y: number): RouteCursor | undefined => {
    const position = clientToMapCoords(x, y);
    const raw = position && projection.invert?.(position);
    if (!routeEditing || !raw || !position) return;
    const { state, geography, options } = routeEditing;
    const snap = snapRouteCursor(state, geography, options, position, raw, projection, scale);
    return snap ? { ...snap, position: projection(coordinates(snap.point)) ?? position }
      : { position, point: groundPoint(state, geography, raw) };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (routeEditing) {
      const cursor = !isDragging && !(e.target as Element | null)?.closest('[data-map-ui="true"]')
        ? resolveRouteCursor(e.clientX, e.clientY) : undefined;
      setRouteCursor(cursor);
      routeEditing.editor.onHover(cursor ? { ...cursor, error: routeEditing.editor.preview(cursor).error } : undefined);
      if (!isDragging) return;
    }

    if (!isDragging) {
      const target = e.target as Element | null;
      if (target?.closest('[data-map-ui="true"]')) {
        if (hovered) setHovered(null);
        return;
      }
      const hit = findRegionAtClientPoint(e.clientX, e.clientY);
      if (hit && rect) {
        setHovered({
          regionId: hit.meta.id,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else if (hovered) {
        setHovered(null);
      }
      return;
    }

    const baseScale = rect
      ? Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT) || 1
      : 1;
    const dx = (e.clientX - dragStartRef.current.x) / baseScale;
    const dy = (e.clientY - dragStartRef.current.y) / baseScale;
    if (
      Math.abs(e.clientX - dragStartRef.current.x) > 4 ||
      Math.abs(e.clientY - dragStartRef.current.y) > 4
    ) {
      dragStartRef.current.moved = true;
    }
    if (!dragStartRef.current.moved) return;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleMapClick = (e: React.MouseEvent) => {
    if (dragStartRef.current.moved) return;
    const target = e.target as Element | null;
    if (target?.closest('[data-map-ui="true"]')) return;
    if (routeEditing) {
      const cursor = resolveRouteCursor(e.clientX, e.clientY);
      if (cursor) routeEditing.editor.onPick(cursor);
      return;
    }
    if (onConstructionPoint) {
      const hit = findRegionAtClientPoint(e.clientX, e.clientY);
      const xy = clientToMapCoords(e.clientX, e.clientY);
      const point = xy && projection.invert?.(xy);
      if (xy && point) {
        const [mx, my] = xy;
        const context = hitCtxRef.current;
        const province = hit && context && provinceGroups.get(hit.meta.id)?.items.find(item =>
          item.path2D && context.isPointInPath(item.path2D, mx, my));
        const coastRadius = .18 * Math.PI / 180 * projection.scale() * scale;
        const coastal = !!hit && [0, Math.PI / 4, Math.PI / 2, Math.PI * .75, Math.PI, Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75]
          .some(angle => !findRegionAtClientPoint(e.clientX + coastRadius * Math.cos(angle), e.clientY + coastRadius * Math.sin(angle)));
        onConstructionPoint(province?.meta ?? hit?.meta ?? null, point, coastal);
      }
      return;
    }
    const xy = clientToMapCoords(e.clientX, e.clientY);
    const routes = xy ? routesAtPoint(visibleRoutes, xy, scale) : [];
    if (routes.length) {
      if (routes.length === 1) selectInfrastructure(routes[0].target);
      else if (xy) {
        setHovered(null);
        setRouteChoices({ x: xy[0] * scale + offsetX, y: xy[1] * scale + offsetY, keys: routes.map(route => route.key) });
      }
      return;
    }
    const hit = findRegionAtClientPoint(e.clientX, e.clientY);
    onSelectRegion?.(hit?.meta ?? null, zoom);
    if (!hit && selectedCityId) onSelectCity(null);
  };

  // Dynamic regional name labels inside current viewport when zoomed in
  const visibleRegionLabels = useMemo(() => {
    if (!atlas || !regionLevel) return [];
    const minSpan = zoom >= 40 ? 0 : zoom >= 18 ? 0.04 : zoom >= 9 ? 0.5 : 1.6;
    const inView = ({ px, py }: ProjectedRegionItem) => px >= vbX && px <= vbX + vbW && py >= vbY && py <= vbY + vbH;
    const labels = new Map<string, { item: ProjectedRegionItem; name: string; country: boolean; selected: boolean }>();
    for (const item of visibleRegions) {
      if (!inView(item)) continue;
      const { id, nationId, name, span, areaKm2 } = item.meta;
      const selected = id === selectedRegionId;
      const country = nationId !== playerNationId && atlas.smallNationIds.has(nationId);
      if (!country && !selected && span < minSpan) continue;
      const key = country ? nationId : id;
      const existing = labels.get(key);
      if (!existing || selected || (!existing.selected && areaKm2 > existing.item.meta.areaKm2)) {
        labels.set(key, { item, name: country ? nations[nationId]?.name ?? name : name, country, selected });
      }
    }
    const ordered = [...labels].sort(([, a], [, b]) =>
      Number(b.selected) - Number(a.selected) || Number(b.country) - Number(a.country) || b.item.meta.areaKm2 - a.item.meta.areaKm2);
    const occupied = cityMarkers.map(({ x, y, diameter }) => {
      const radius = (diameter / 2 + 2) / scale;
      return { x: (x - offsetX) / scale, y: (y - offsetY) / scale, width: radius, height: radius };
    });
    const results: Array<{ key: string; name: string; country: boolean; selected: boolean; x: number; y: number }> = [];
    for (const [key, label] of ordered) {
      const fontSize = (label.selected || label.country ? 10.5 : 8.5) / zoom;
      const { px: x, py } = label.item;
      const width = fontSize * label.name.length * .29 + 3 / scale;
      const height = fontSize * .65;
      const shift = 22 / scale + height;
      const y = [py, py + shift, py - shift].find(candidate =>
        candidate >= vbY + height && candidate <= vbY + vbH - height &&
        !occupied.some(other => Math.abs(other.x - x) < other.width + width &&
          Math.abs(other.y - candidate) < other.height + height));
      if (y === undefined) continue;
      occupied.push({ x, y, width, height });
      results.push({ key, name: label.name, country: label.country, selected: label.selected, x, y });
      if (results.length === 42) break;
    }
    return results;
  }, [atlas, cityMarkers, regionLevel, nations, offsetX, offsetY, playerNationId, scale, selectedRegionId, vbX, vbY, vbW, vbH, visibleRegions, zoom]);

  const hoveredItem = hovered ? projectedById[hovered.regionId] : null;
  const hoverSegment = routeEditing && routeCursor ? routeEditing.editor.preview(routeCursor) : undefined;
  const hoveredControllerId = hoveredItem
    ? getRegionControllerId(hoveredItem.meta, regionControllers, nations)
    : null;
  const hoveredController = hoveredControllerId ? nations[hoveredControllerId] : undefined;
  const hoveredNation = (regionLevel && hoveredItem ? nations[hoveredItem.meta.nationId] : undefined) ?? hoveredController;

  const selectedRegionItem = selectedRegionId ? projectedById[selectedRegionId] : null;
  const choiceRoutes = routeChoices ? routeChoices.keys.flatMap(key => visibleRoutes.find(route => route.key === key) ?? []) : [];
  const highlightedPoint = selectedRegionItem?.meta.mapPoint ? selectedRegionItem : hoveredItem?.meta.mapPoint ? hoveredItem : null;
  const usesFineOutline = (item: ProjectedRegionItem) => atlas?.smallNationIds.has(item.meta.nationId);
  const fineDash = `${2.4 / scale} ${2 / scale}`;

  return (
    <div
      ref={containerRef}
      data-testid="world-map-stage"
      data-zoom={zoom.toFixed(2)}
      data-selection-level={regionLevel ? 'region' : 'nation'}
      data-regions-loaded={projectedRegions.length}
      className={`relative h-full w-full overflow-hidden bg-mandate-canvas select-none ${
        isDragging ? 'cursor-grabbing' : hoveredItem ? 'cursor-pointer' : 'cursor-grab'
      }`}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleMapClick}
      onPointerLeave={() => {
        setRouteCursor(undefined);
        routeEditing?.editor.onHover(undefined);
        setIsDragging(false);
        setHovered(null);
      }}
    >
      {/* Layer A: High-Speed HiDPI Canvas 2D renderer for all 3,109 sub-national regions & dynamic borders */}
      <canvas
        ref={canvasRef}
        aria-label="Mapa geopolítico mundial regional de alta resolución"
        className="block h-full w-full"
      />

      {/* Layer B: Lightweight Pixel-Locked SVG Overlay for Highlights & Regional Labels */}
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="false"
      >
        <g>
          <TransportRoutes routes={visibleRoutes} selected={selectedTransport} placing={placing} onSelect={selectInfrastructure} />
          {(draftPoints.length > 0 || routeEditing) && <g aria-label="Trazado provisional">
            {routeEditing && zoom >= 7 && routeEditing.options.anchors.map(({ point, name }) => {
              const xy = projection(coordinates(point));
              return xy && <circle key={point.node!.kind + point.node!.id} cx={xy[0]} cy={xy[1]} r={5 / scale}
                fill="none" stroke="#9fe7dc" strokeWidth={1 / scale}><title>{name}</title></circle>;
            })}
            <polyline points={drawArc(constructionDraft)} fill="none" stroke="#fff1c8"
              strokeWidth={2 / scale} strokeDasharray={`${5 / scale} ${3 / scale}`} />
            {draftPoints.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={4 / scale}
              fill={constructionDraft[index]?.node ? '#9fe7dc' : '#fff1c8'} />)}
            {routeCursor && routeEditing && <>
              {hoverSegment?.from && hoverSegment.to && <polyline points={drawArc([hoverSegment.from, hoverSegment.to])} fill="none"
                stroke={hoverSegment.error ? '#ff8b89' : '#fff1c8'} strokeWidth={2 / scale} strokeDasharray={`${4 / scale} ${4 / scale}`} />}
              {hoverSegment?.next && hoverSegment.to && <polyline points={drawArc([hoverSegment.to, hoverSegment.next])} fill="none"
                stroke={hoverSegment.error ? '#ff8b89' : '#fff1c8'} strokeWidth={2 / scale} strokeDasharray={`${4 / scale} ${4 / scale}`} />}
              {hoverSegment?.from && !hoverSegment.to && (() => {
                const xy = projection(coordinates(hoverSegment.from));
                return xy && <line x1={xy[0]} y1={xy[1]} x2={routeCursor.position[0]} y2={routeCursor.position[1]}
                  stroke="#ff8b89" strokeWidth={2 / scale} strokeDasharray={`${4 / scale} ${4 / scale}`} />;
              })()}
              <circle cx={routeCursor.position[0]} cy={routeCursor.position[1]} r={6 / scale} fill="none"
                stroke={hoverSegment?.error ? '#ff8b89' : routeCursor.point?.node ? '#9fe7dc' : '#fff1c8'} strokeWidth={1.5 / scale} />
            </>}
          </g>}
          {highlightedPoint && !isTitleMode && (
            <circle cx={highlightedPoint.px} cy={highlightedPoint.py} r={4 / scale}
              fill="none" stroke="#ffe7b8" strokeWidth={1 / scale} />
          )}
          {/* Hovered Region Highlight */}
          {regionLevel && hoveredItem?.pathD && (
            <path
              d={hoveredItem.pathD}
              fill="#ffffff"
              fillOpacity={0.14}
              stroke="#eef5fc"
              strokeWidth={usesFineOutline(hoveredItem) ? 0.7 / scale : 1.1 / zoom}
              strokeDasharray={usesFineOutline(hoveredItem) ? fineDash : undefined}
              pointerEvents="none"
            />
          )}

          {/* Selected Specific Region Highlight */}
          {selectedRegionItem?.pathD && !isTitleMode && !selectedNationId && (
            <path
              d={selectedRegionItem.pathD}
              fill="#f7ddb0"
              fillOpacity={0.18}
              stroke="#ffe7b8"
              strokeWidth={usesFineOutline(selectedRegionItem) ? 0.9 / scale : 1.55 / zoom}
              strokeDasharray={usesFineOutline(selectedRegionItem) ? fineDash : undefined}
              pointerEvents="none"
            />
          )}

          {/* Dynamic Regional Cartographic Labels on Medium/Deep Zoom */}
          {visibleRegionLabels.length > 0 && (
            <g pointerEvents="none">
              {visibleRegionLabels.map(({ key, name, country, selected: isSelected, x, y }) => {
                const fontSize = (isSelected || country ? 10.5 : 8.5) / zoom;
                return (
                  <text
                    key={`lbl-${key}`}
                    data-map-label={country ? 'country' : 'region'}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isSelected ? '#fff2d6' : '#dce6f0'}
                    fillOpacity={isSelected ? 0.98 : 0.82}
                    stroke="#07101a"
                    strokeWidth={2.2 / zoom}
                    paintOrder="stroke"
                    fontSize={fontSize}
                    fontFamily="DM Sans, sans-serif"
                    fontWeight={isSelected ? '700' : '600'}
                  >
                    {name}
                  </text>
                );
              })}
            </g>
          )}
        </g>
      </svg>

      {atlas && cityMarkers.length > 0 && (
        <CityMarkers
          markers={cityMarkers}
          regionsById={atlas.regionsById}
          nations={nations}
          viewport={viewportSize}
          selectedCityId={placing ? null : selectedCityId}
          onSelect={onSelectCity}
          onExpand={city => centerCameraAt(city.lon, city.lat, Math.max(4, zoom * 2.4))}
        />
      )}
      {!isTitleMode && (
        <PhysicalMapMarkers clusters={physicalMarkers} selected={selectedPhysical} viewport={viewportSize} onSelect={onSelectPhysical} />
      )}
      {!placing && visibleTerminalMarkers.length > 0 &&
        <TransportMarkers markers={visibleTerminalMarkers} selected={selectedTransport} onSelect={selectInfrastructure} />}
      {!placing && companyMarkers.length > 0 && onSelectCompany && <CompanyMapMarkers points={companyMarkers} onSelect={onSelectCompany} />}
      {!placing && propertyGroups.length > 0 && onSelectPersonalProperty &&
        <PersonalPropertyMarkers groups={propertyGroups} viewport={viewportSize} onSelect={onSelectPersonalProperty} />}
      {!placing && routeChoices && choiceRoutes.length > 0 &&
        <TransportRouteChoices routes={choiceRoutes} x={routeChoices.x} y={routeChoices.y} viewport={viewportSize}
          onSelect={selectInfrastructure} onClose={() => setRouteChoices(undefined)} />}
      {placing && <div className={`absolute inset-0 z-[15] ${isDragging ? 'cursor-grabbing' : 'cursor-crosshair'}`} aria-label="Colocar infraestructura en el mapa" />}

      {/* Loading Indicator while 10m Atlas Loads */}
      {!atlas && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-mandate-canvas/80 text-xs text-mandate-muted">
          Cargando mapa regional…
        </div>
      )}

      {/* Territorial information at the active selection level */}
      {!placing && hovered && hoveredItem && hoveredNation && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-30 min-w-[215px] max-w-[270px] border-t border-mandate-border bg-mandate-canvas/96 px-3 py-2.5 text-xs shadow-lg"
          style={{
            left: Math.min(
              (containerRef.current?.clientWidth ?? 900) - 280,
              Math.max(12, hovered.x + 16)
            ),
            top: Math.min(
              (containerRef.current?.clientHeight ?? 600) - 130,
              Math.max(68, hovered.y + 14)
            ),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              {regionLevel && <NationFlag nation={hoveredNation} size="xs" showInfo={false} />}
              <span className="truncate font-semibold text-mandate-text">{hoveredNation.name}</span>
            </div>
            <span className="font-mono-num text-[11px] text-mandate-accent shrink-0">
              ${Math.round(hoveredNation.gdp).toLocaleString('es-ES')}B
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-mandate-accent">
            {regionLevel ? <RegionFlag region={hoveredItem.meta} size="xs" /> : <NationFlag nation={hoveredNation} size="xs" showInfo={false} />}
            <span className="truncate font-medium">{regionLevel ? hoveredItem.meta.name : hoveredNation.capital}</span>
          </div>
          {regionLevel && hoveredController && hoveredController.id !== hoveredNation.id && (
            <p className="mt-1 truncate text-[11px] text-mandate-muted">Control territorial · {hoveredController.name}</p>
          )}
          {theme && (() => {
            const regionalReading = theme.regions[hoveredItem.meta.id];
            const nationalReading = !regionalReading && hoveredControllerId ? theme.nations?.[hoveredControllerId] : undefined;
            const reading = regionalReading ?? nationalReading;
            if (reading?.value === undefined) return <p className="mt-1 text-[11px] text-mandate-muted">
              {hoveredItem.meta.parentRegionId && theme.definition.scope === 'regional'
                ? 'Este indicador se publica por región. La provincia no tiene una cifra propia.'
                : 'No se dispone de una cifra de este indicador para el territorio señalado.'}
            </p>;
            const scopeNote = nationalReading && regionLevel && hoveredController
              ? ` (dato nacional · ${hoveredController.name})`
              : '';
            return (
              <div className="mt-1 text-[11px] text-mandate-text">
                <strong>
                  {theme.definition.title}{scopeNote} · {reading.value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} {theme.definition.unit}
                </strong>
                <p className="text-mandate-muted">{thematicPeriodLabel(theme)}. {thematicExplanation(theme)}</p>
              </div>
            );
          })()}
          <div className="mt-1 flex items-center justify-between gap-1.5 text-[11px] text-mandate-muted">
            <span className="truncate">
              {hoveredNation.region} · {hoveredNation.bloc}
            </span>
            {hoveredController?.id === playerNationId && (
              <span className="shrink-0 font-medium text-mandate-accent">Tu Nación</span>
            )}
          </div>
        </div>
      )}

      {/* Title-Mode Only Bottom-Right Zoom Controls (in playing mode, all map controls live in the unified top bar) */}
      {isTitleMode && (
        <div
          data-map-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-5 bottom-5 z-20 flex items-center gap-1 border-t border-mandate-border/75 bg-mandate-canvas/93 px-1"
        >
          <span className="font-mono-num px-2 text-[11px] text-mandate-muted select-none">
            {zoom >= 10 ? `${Math.round(zoom)}×` : `${zoom.toFixed(1)}×`}
          </span>
          <button
            type="button"
            aria-label="Acercar mapa"
            onClick={(e) => {
              e.currentTarget.blur();
              zoomTowardPoint(1.6);
            }}
            className="map-control grid h-8 w-8 place-items-center"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Alejar mapa"
            onClick={(e) => {
              e.currentTarget.blur();
              zoomTowardPoint(0.625);
            }}
            className="map-control grid h-8 w-8 place-items-center"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Centrar mapa"
            onClick={(e) => {
              e.currentTarget.blur();
              resetCamera();
            }}
            className="map-control flex h-8 items-center gap-1.5 px-2.5 text-xs whitespace-nowrap"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Centrar</span>
          </button>
        </div>
      )}
    </div>
  );
});
