/**
 * Full-screen paths explorer showing a read-only copy of the current diagram.
 */
function PathsExplorer(srouceGraph, onClose) {
	this.sourceGraph = srouceGraph;
	this.graph = null;

	this.container = null;
	this.graphContainer = null;

	this.pathMaps = null;
	this.pathArrays = null;
	this.linearPathArrays = null;

	this.maxDepth = 50;
	this.maxVisited = 2;
	this.duration = 1;
	this.speed = 0.6;

	this.onClose = onClose;
	this.closed = false;
	this.playing = false;

	this.openDialog = this.openDialog.bind(this);
	this.play = this.play.bind(this);
	this.close = this.close.bind(this);
	this.handleKeys = this.handleKeys.bind(this);
};

/**
 * Pay animations, needs binding because use it use `this.playing`
 */
PathsExplorer.prototype.play = function () {

	if (this.graphContainer) {
		const svgElement = this.graphContainer.querySelector('svg');
		if (svgElement) {

			if (!this.pathMaps) {
				const svgElement = this.graphContainer.querySelector('svg');
				if (svgElement) {
					this.pathMaps = this.createPathMaps(this.graph.getModel());
					this.linkPathsMaps(svgElement, this.pathMaps);
					console.log(this.pathMaps);
				}
			}

			if (!this.pathArrays && this.pathMaps) {
				this.pathArrays = this.createPathArrays(this.pathMaps, this.maxDepth, this.maxVisited, this.duration);
				console.log(this.pathArrays);
			}

			if (!this.linearPathArrays && this.pathArrays) {
				this.linearPathArrays = this.createLinearPathArrays(this.pathArrays);
				console.log(this.linearPathArrays);
			}

			if (!this.playing) {
				if (this.linearPathArrays) {
					this.playing = this.playLinearPathArrays(svgElement, this.linearPathArrays, this.speed);
				}
			} else {
				svgElement.setCurrentTime(0);
			}
		}
	}
}

/**
 * Opens a full-screen modal dialog and renders a read-only copy 
 * of the current editor graph inside it. Needs binding because it
 * use `this`. Dependes on external `mxUtils`, `mxResources` and 
 * `mxCodec`
 */
PathsExplorer.prototype.openDialog = function () {

	// FIXME: keep tooltips
	// if (this.sourceGraph.tooltipHandler != null) {
	// 	this.sourceGraph.tooltipHandler.hide();
	// }

	if (!this.container) {
		this.container = this.createContainer(this.sourceGraph);
	}

	if (!this.graphContainer) {
		this.graphContainer = this.createGraphContainer();
		this.container.appendChild(this.graphContainer);

		const actions = this.createActions(this.play, this.close);
		this.container.appendChild(actions);

		window.addEventListener('keydown', this.handleKeys, true);
	}

	if (!this.graph) {
		this.graph = this.createGraph(this.graphContainer, this.sourceGraph);
		this.fitAndCenter(this.graph);
	}
};

/**
 * Creates the main container
 */
PathsExplorer.prototype.createContainer = function (sourceGraph) {
	const zIndex = parseInt(mxUtils.getCurrentStyle(this.sourceGraph.container).zIndex);

	const container = document.createElement('div');
	container.style.position = 'fixed';
	container.style.left = '0px';
	container.style.top = '0px';
	container.style.width = '100%';
	container.style.height = '100%';
	container.style.overflow = 'hidden';
	container.style.touchAction = 'none';
	container.style.zIndex = (isNaN(zIndex)) ? 999 : Math.max(999, zIndex + 2);
	container.style.userSelect = 'none';
	container.style.fontFamily = 'Helvetica, Arial, sans-serif';
	container.style.color = (Editor.isDarkMode()) ? '#e6e6e6' : '#333333';
	container.style.backgroundColor = (Graph.isSafeCssColor(this.sourceGraph.background)) ?
		sourceGraph.background : Editor.getDefaultPageBackgroundColor();
	container.setAttribute('role', 'dialog');
	container.setAttribute('aria-modal', 'true');
	container.setAttribute('aria-label', mxResources.get('paths'));
	container.setAttribute('tabindex', '-1');
	container.style.outline = 'none';
	container.style.outlineOffset = '-2px';
	container.focus({ preventScroll: true });
	document.body.appendChild(container);

	return container
}

/**
 * Creates the graph container
 */
PathsExplorer.prototype.createGraphContainer = function () {
	const graphContainer = document.createElement('div');
	graphContainer.style.position = 'absolute';
	graphContainer.style.left = '0px';
	graphContainer.style.top = '0px';
	graphContainer.style.width = '100%';
	graphContainer.style.height = '100%';
	graphContainer.style.overflow = 'hidden';

	return graphContainer;
}

/**
 * Creates the actions top right
 */
PathsExplorer.prototype.createActions = function (play, close) {
	const actions = document.createElement('div');
	actions.style.position = 'absolute';
	actions.style.right = '14px';
	actions.style.top = '12px';
	actions.style.display = 'flex';
	actions.style.gap = '6px';
	actions.style.zIndex = 1;

	const playBtn = this.createButton('\u25b6', mxResources.get('play'), play);
	playBtn.style.fontSize = '14px';
	actions.appendChild(playBtn);

	const closeBtn = this.createButton('\u2715', mxResources.get('close'), close);
	closeBtn.style.fontSize = '14px';
	actions.appendChild(closeBtn);

	return actions;
}

PathsExplorer.prototype.createGraph = function (graphContainer, sourceGraph) {
	const graph = new Graph(graphContainer, null, null, sourceGraph.getStylesheet());
	graph.resetViewOnRootChange = false;
	graph.foldingEnabled = false;
	graph.gridEnabled = false;
	graph.autoScroll = false;
	graph.pageVisible = false;
	graph.setTooltips(false);
	graph.setConnectable(false);
	graph.setPanning(true);
	graph.panningHandler.ignoreCell = true;
	graph.panningHandler.useLeftButtonForPanning = true;
	graph.setEnabled(false);
	graph.getFoldingImage = function () { return null; };
	graph.click = function () { };
	graph.dblClick = function () { };
	graph.getLinkForCell = function () { return null; };
	graph.background = sourceGraph.background;
	graph.backgroundImage = sourceGraph.backgroundImage;
	graph.shadowVisible = sourceGraph.shadowVisible;
	graph.mathEnabled = sourceGraph.mathEnabled;
	graph.adaptiveColors = sourceGraph.adaptiveColors;
	graph.enableFlowAnimation = sourceGraph.enableFlowAnimation;
	graph.shapeBackgroundColor = sourceGraph.shapeBackgroundColor;
	graph.shapeForegroundColor = sourceGraph.shapeForegroundColor;
	graph.hiddenTags = (sourceGraph.hiddenTags != null) ? sourceGraph.hiddenTags.slice() : [];
	graph.setMeasureScale(sourceGraph.measureScale);

	// TODO: review cell renderer for data-cell-id
	const cellRenderer = graph.cellRenderer;
	const initializeShape = cellRenderer.initializeShape;
	cellRenderer.initializeShape = function (state) {
		initializeShape.apply(this, arguments);
		const shape = state.shape;
		if (state != null && state.cell != null && state.cell.id != null &&
			shape != null && shape.node != null) {
			shape.node.setAttribute('data-cell-id', state.cell.id);
		}
	};
	const initializeLabel = cellRenderer.initializeLabel;
	cellRenderer.initializeLabel = function (state, shape) {
		initializeLabel.apply(this, arguments);
		if (state != null && state.cell != null && state.cell.id != null &&
			shape != null && shape.node != null) {
			shape.node.setAttribute('data-cell-id', state.cell.id + '-label');
		}
	};

	const xmlDocument = mxUtils.createXmlDocument();
	const node = new mxCodec(xmlDocument).encode(sourceGraph.getModel());
	xmlDocument.appendChild(node);
	new mxCodec(xmlDocument).decode(node, graph.getModel());
	graph.view.validate();

	return graph;
}

/**
 * Handles the keys for the buttons in the given overlay: Tab and Shift+Tab
 * move the focus to the next or previous button and keep it in the overlay,
 * Enter and Space click the focused button. Returns true if the given
 * event was handled. 
 * 
 * Needs binding because it use `this.container` and `this.close`. Depends
 * on external `mxUtils` and `mxEvent`
 */
PathsExplorer.prototype.handleKeys = function (evt) {
	const active = document.activeElement;

	if (!mxEvent.isControlDown(evt) && !mxEvent.isMetaDown(evt)) {
		if (evt.keyCode == 27 /* Escape */) {
			this.close();
			mxEvent.consume(evt);
			return true;
		} else if (evt.keyCode == 9 && !mxEvent.isControlDown(evt) &&
			!mxEvent.isMetaDown(evt) && !mxEvent.isAltDown(evt)) {

			const buttons = [];
			const buttonElements = this.container.getElementsByTagName('button');
			for (var index = 0; index < buttonElements.length; index++) {
				if (!buttonElements[index].disabled && buttonElements[index].getClientRects().length > 0 &&
					mxUtils.getCurrentStyle(buttonElements[index]).visibility != 'hidden') {
					buttons.push(buttonElements[index]);
				}
			}

			if (buttons.length > 0) {
				const n = buttons.length;
				const i = mxUtils.indexOf(buttons, active);
				const back = mxEvent.isShiftDown(evt);
				buttons[(i < 0) ? ((back) ? n - 1 : 0) :
					(i + ((back) ? n - 1 : 1)) % n].focus();
			}
			mxEvent.consume(evt);
			return true;
		}
		else if ((evt.keyCode == 13 || evt.keyCode == 32) && active != null &&
			active.nodeName == 'BUTTON' && this.container.contains(active)) {
			active.click();
			mxEvent.consume(evt);
			return true;
		}
	}

	return false;
};


/**
 * Close the dialog. Needs binding because it use `this.graph.destroy`
 * and `this.container.parentNode.removeChild(this.container);`
 */
PathsExplorer.prototype.close = function () {
	if (!this.closed) {
		this.closed = true;

		window.removeEventListener('keydown', this.handleKeys, true);

		// if (v != null) {
		// 	resizeObserver.disconnect();
		// 	resizeObserver = null;
		// }

		if (this.onClose != null) {
			this.onClose();
		}

		if (this.graph != null) {
			this.graph.destroy();
		} else {
			console.warn('could not remove Paths Explorer graph');
		}

		if (this.container != null && this.container.parentNode != null) {
			this.container.parentNode.removeChild(this.container);
		} else {
			console.warn('could not remove Paths Explorer contaner');
		}
	}
};

/**
 * Creates a round button with the given text or node, title and handler,
 * also used for the controls of presentation mode. The title is the name of
 * the button for assistive technologies. Depends on `mxUtils` and `mxEvent`
 */
PathsExplorer.prototype.createButton = function (text, title, funct) {
	const btn = document.createElement('button');
	btn.setAttribute('type', 'button');
	btn.style.width = '36px';
	btn.style.height = '36px';
	btn.style.margin = '0';
	btn.style.padding = '0';
	btn.style.display = 'flex';
	btn.style.alignItems = 'center';
	btn.style.justifyContent = 'center';
	btn.style.borderRadius = '10px';
	btn.style.fontFamily = 'inherit';
	btn.style.fontSize = '18px';
	btn.style.color = 'inherit';
	btn.style.cursor = 'pointer';
	btn.style.backgroundColor = 'rgba(127, 127, 127, 0.12)';
	btn.style.border = '1px solid rgba(127, 127, 127, 0.3)';
	btn.style.backdropFilter = 'blur(6px)';
	btn.style.outlineOffset = '2px';
	btn.setAttribute('title', title);
	btn.setAttribute('aria-label', title);

	const label = document.createElement('span');
	label.setAttribute('aria-hidden', 'true');
	mxUtils.write(label, text);
	btn.appendChild(label);

	// Outline for keyboard focus only
	mxEvent.addListener(btn, 'focus', function () {
		btn.style.outline = (btn.matches == null || btn.matches(':focus-visible')) ?
			'2px solid #1a73e8' : 'none';
	});

	mxEvent.addListener(btn, 'blur', function () {
		btn.style.outline = '';
	});

	mxEvent.addListener(btn, 'click', function (evt) {
		funct(evt);
		mxEvent.consume(evt);
	});

	// Keeps the gestures of the diagram behind the button from starting. The
	// default action is kept: a consumed touchstart suppresses the click in
	// iOS, where mxClient.IS_POINTER is false and touch events are used.
	mxEvent.addGestureListeners(btn, function (evt) {
		evt.stopPropagation();
	});

	// No double tap zoom for quick taps
	btn.style.touchAction = 'manipulation';

	return btn;
};

/**
 * Returns true if the user prefers reduced motion.
 */
PathsExplorer.prototype.isReducedMotion = function () {
	return window.matchMedia != null && window.matchMedia(
		'(prefers-reduced-motion: reduce)').matches;
};

/*
 * Fast strip HTML tags for labels, also non-breaking space entities
 * and placeholders 
*/
PathsExplorer.prototype.fastStripHtml = function (html) {
	if (html && html.length && html.length > 0) {
		return html
			.replace(/<[^>]*>/g, " ")        // strip HTML tags
			.replace(/&nbsp;|&#160;/gi, " ") // replace non-breaking space entities
			.replace(/%[^%]*%/g, " ")        // placeholders
			.replace(/\s+/g, " ")            // collapse repeated whitespace
			.trim();
	}

	return null;
}

/*
 * Extract labels for values, process placeholders
 * if possible, and strip HTML  
*/
PathsExplorer.prototype.getLabelValue = function (value) {
	if (!value) {
		return null;
	}
	if (typeof value === "string") {
		if (value.trim().length > 0) {
			return this.fastStripHtml(value);
		}
		return null;
	} else if (typeof value === "object") {
		if (value.attributes && value.attributes.label && value.attributes.label.textContent &&
			value.attributes.label.textContent.length > 0) {
			var label = value.attributes.label.textContent;
			for (var index = 0; index < value.attributes.length; index++) {
				const attribute = value.attributes[index];
				if (attribute.textContent && attribute.textContent.length > 0 && attribute.name
					&& attribute.name.length > 0) {
					label = label.replaceAll('%' + attribute.name + '%', attribute.textContent);
				}
			}
			return this.fastStripHtml(label);
		}
	}
	return null;
}

/**
 * Fit and center the graph 
 */
PathsExplorer.prototype.fitAndCenter = function (graph) {
	const bounds = graph.getGraphBounds();
	if (bounds.width > 0 && bounds.height > 0) {
		graph.maxFitScale = 1;
		graph.fit(40);
		graph.maxFitScale = null;
		graph.center(true, true);
	}
	else {
		graph.view.scaleAndTranslate(1, 0, 0);
	}
};


/**
 * Create graph maps for node and edges form a graph model
 */
PathsExplorer.prototype.createPathMaps = function (mxGraphModel) {
	const mxCellMap = new Map();
	const mxCellVertexMap = new Map();
	const pathEdgeMap = new Map();
	const pathNodeMap = new Map();

	const mxCells = mxGraphModel.getCells();
	for (var index = 0; index < mxCells.length; index++) {
		const mxCell = mxCells[index];
		mxCellMap.set(mxCell.id, mxCell);

		if (mxCell.isEdge()) {
			const label = this.getLabelValue(mxCell.getValue());
			const source = mxCell.source ? mxCell.source.getId() : null;
			const target = mxCell.target ? mxCell.target.getId() : null;

			const pathEdge = this.createPathEdge(mxCell.getId(), label, mxCell.getStyle(), index, source, target);
			pathEdgeMap.set(pathEdge.id, pathEdge);
		} else if (mxCell.isVertex()) {
			mxCellVertexMap.set(mxCell.getId(), mxCell);
		}
	}

	for (const [id, mxCell] of mxCellVertexMap) {
		if (mxCell.getParent() && mxCell.getValue()) {
			const pathEdge = pathEdgeMap.get(mxCell.getParent().getId());
			if (pathEdge) {
				pathEdge.label = this.getLabelValue(mxCell.getValue());
			}
		}
	}

	var index = 0;
	for (const [id, pathEdge] of pathEdgeMap) {
		if (pathEdge.source) {
			const mxCell = mxCellMap.get(pathEdge.source);
			if (mxCell) {
				var pathNode = pathNodeMap.get(mxCell.getId());
				if (!pathNode) {
					const label = mxCell.getValue() ? this.getLabelValue(mxCell.getValue()) : null;
					pathNode = this.createPathNode(mxCell.getId(), label, mxCell.getStyle(), index++);
					pathNodeMap.set(pathNode.id, pathNode);
				}
				pathNode.sources.push(pathEdge);
				if (pathNode.end) {
					pathNode.end = false;
				}
			}
		}
		if (pathEdge.target) {
			const mxCell = mxCellMap.get(pathEdge.target);
			if (mxCell) {
				var pathNode = pathNodeMap.get(mxCell.getId());
				if (!pathNode) {
					const label = mxCell.getValue() ? this.getLabelValue(mxCell.getValue()) : null;
					pathNode = this.createPathNode(mxCell.getId(), label, mxCell.getStyle(), index++);
					pathNodeMap.set(pathNode.id, pathNode);
				}
				pathNode.targets.push(pathEdge);
				if (pathNode.start) {
					pathNode.start = false;
				}
			}
		}
	}

	return { pathNodeMap, pathEdgeMap };
}

/**
 * Create graph edge
 */
PathsExplorer.prototype.createPathEdge = function (id, label, style, order, source, target, path = null) {
	return {
		'id': id,
		'label': label,
		'style': style,
		'order': order,
		'source': source,
		'target': target,
		'path': path
	}
}

/**
 * Create graph node
 */
PathsExplorer.prototype.createPathNode = function (id, label, style, order, path = null, maxVisits = null, duration = null) {
	return {
		'id': id,
		'label': label,
		'style': style,
		'order': order,
		'path': path,
		'maxVisits': maxVisits,
		'duration': duration,
		'start': true,
		'end': true,
		'sources': [],
		'targets': []
	}
}

/**
 * Create path arrays
 */
PathsExplorer.prototype.createPathArrays = function (pathMaps, maxDepth = Infinity, maxVisited = Infinity, duration = 1) {
	const pathNodeMap = pathMaps.pathNodeMap;
	const nodeArrays = [];
	const durationArrays = [];
	const pathArrays = [];

	function walk(node, visited, depth, nodeArray, durationArray, pathArray) {
		if (node.end) {
			nodeArrays.push([...nodeArray])
			durationArrays.push([...durationArray]);
			pathArrays.push([...pathArray]);
			return;
		}

		if (depth > maxDepth - 1) {
			return;
		}

		for (const edge of node.sources ?? []) {
			const source = pathNodeMap.get(edge.target);
			const sourceDuration = duration; // TODO: parseInt(target.duration) ? parseInt(target.duration) : duration;

			const visit = visited.get(source.id);
			if (visit) {
				if (visit >= maxVisited) {
					continue;
				}
				visited.set(source.id, visit + 1);
			} else {
				visited.set(source.id, 1);
			}

			nodeArray.push(source);
			durationArray.push(sourceDuration);
			pathArray.push(edge.path, source.path);

			walk(source, visited, depth + 1, nodeArray, durationArray, pathArray);

			pathArray.splice(-2);
			durationArray.splice(-1);
			nodeArray.splice(-1);

			visited.delete(source.id);
		}
	};

	for (const [key, node] of pathNodeMap) {
		if (node.start) {
			const nodeDuration = duration; // TODO: parseInt(node.duration) ? parseInt(node.duration) : duration;
			walk(node, new Map([[node.id, 1]]), 1, [node], [nodeDuration], [node.path]);
		}
	}

	return { 'nodes': nodeArrays, 'durations': durationArrays, 'paths': pathArrays };
};

/**
 * Create linear path arrays
 */
PathsExplorer.prototype.createLinearPathArrays = function (pathArrays) {
	const linearLabelArray = pathArrays.nodes.map(nodeArray =>
		nodeArray.map((node, index) => (index === 0 ? node.label : node.label)).join(" > ")
	);
	const linearPathArray = pathArrays.paths.map(pathArray => {
		const paths = [];
		for (var index = 0; index < pathArray.length; index++) {
			const path = pathArray[index];
			if (path == null || typeof path !== "string" || path.trim().length === 0) {
				continue;
			}
			if (index === 0) {
				paths.push(path);
			} else {
				paths.push(path.replace(/^M/, "L"));
			}
		}
		return paths.join(" ");
	});
	const linearDurationArray = pathArrays.durations.map(durationArray =>
		durationArray.reduce((a, b) => a + b, 0)
	);
	const linearVisitArray = pathArrays.nodes.map((nodeArray) => {
		const visits = new Map();
		for (var index = 0; index < nodeArray.length; index++) {
			const node = nodeArray[index];
			const count = visits.get(node.id);
			if (!count) {
				visits.set(node.id, 1);
			} else {
				visits.set(node.id, count + 1);
			}
		}
		return [...visits.entries()];
	});
	return { 'labels': linearLabelArray, 'paths': linearPathArray, 'durations': linearDurationArray, 'visits': linearVisitArray };
};

/**
 * Link path maps to SVG paths
 */
PathsExplorer.prototype.linkPathsMaps = function (svgElement, pathMaps) {
	for (const [key, pathNode] of pathMaps.pathNodeMap) {

		const nodeElement = svgElement.querySelector('g[data-cell-id="' + pathNode.id + '"]');
		if (nodeElement) {
			const path = this.getNodePath(svgElement, nodeElement);
			if (path) {
				pathNode.path = path;
			}
		}

		for (const pathEdge of pathNode.sources) {
			const pathElements = svgElement.querySelectorAll('g[data-cell-id="' + pathEdge.id + '"]>path');
			const pathElement = pathElements.length > 2 ? pathElements[1] : pathElements[0];
			if (pathElement) {
				const path = pathElement.getAttribute('d');
				if (path) {
					pathEdge.path = path;
				}
			}
		}
		for (const pathEdge of pathNode.targets) {
			const pathElements = svgElement.querySelectorAll('g[data-cell-id="' + pathEdge.id + '"]>path');
			const pathElement = pathElements.length > 2 ? pathElements[1] : pathElements[0];
			if (pathElement) {
				const path = pathElement.getAttribute('d');
				if (path) {
					pathEdge.path = path;
				}
			}
		}
	}
};

/*
 * Get the path for a SVG node elements
*/
PathsExplorer.prototype.getNodePath = function (svgElement, nodeElement) {
	const targetElement = nodeElement;
	if (nodeElement != null) {
		const bbox = nodeElement.getBBox();
		const point = svgElement.createSVGPoint();
		point.x = bbox.x + bbox.width / 2;
		point.y = bbox.y + bbox.height / 2;

		const ctm = nodeElement.getCTM();
		const absolute = point.matrixTransform(ctm);
		const path = 'M ' + absolute.x + ' ' + (absolute.y);

		return path;
	}
	return null;
};


/**
 * Play linear path arrays by adding circles with animations
 */
PathsExplorer.prototype.playLinearPathArrays = function (svgElement, linearPathArrays, speed = 0.6) {
	const paths = linearPathArrays.paths;
	const durations = linearPathArrays.durations;

	var groupElement = svgElement.querySelector('svg>g');
	if (!groupElement) {
		groupElement = svgElement;
	}
	if (groupElement) {
		var playGroupElement = groupElement.querySelector('g[data-cell-id="path-explorer-play"]');
		if (!playGroupElement) {
			playGroupElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
			playGroupElement.setAttribute('data-cell-id', 'path-explorer-play');
			groupElement.appendChild(playGroupElement);
		} else {
			return false;
		}

		const defsElement = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
		for (var index = 0; index < paths.length; index++) {
			const path = paths[index];

			const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			pathElement.setAttribute('id', 'path-explorer-play-' + index + '-path');
			pathElement.setAttribute('d', path);
			defsElement.appendChild(pathElement);
		}
		playGroupElement.appendChild(defsElement);

		const playElements = [];
		for (var index = 0; index < paths.length; index++) {
			const duration = index < durations.length ? durations[index] : durations[durations.length];

			const playElement = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
			playElement.setAttribute('data-cell-id', 'path-explorer-play-' + index);
			playElement.setAttribute('r', '5');
			playElement.setAttribute('fill', '#ef4444');

			const animateMotionElement = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
			animateMotionElement.setAttribute('dur', duration + 's');
			animateMotionElement.setAttribute('repeatCount', '1');
			animateMotionElement.setAttribute('fill', 'freeze');
			animateMotionElement.setAttribute('rotate', 'auto');

			const mpathElement = document.createElementNS('http://www.w3.org/2000/svg', 'mpath');
			mpathElement.setAttribute('href', '#path-explorer-play-' + index + '-path');

			animateMotionElement.appendChild(mpathElement);
			playElement.appendChild(animateMotionElement);
			playElements.push(playElement);
		}

		svgElement.setCurrentTime(0);
		for (var index = 0; index < playElements.length; index++) {
			playGroupElement.appendChild(playElements[index]);
		}
		return true;
	}
	return false;
};



