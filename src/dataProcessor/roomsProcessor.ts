import { InsightError } from "../controller/IInsightFacade";
import { Room } from "../model/Room";
import JSZip from "jszip";
const parse5 = require("parse5");
const http = require("http");

interface BuildingInfo {
	fullname: string;
	shortname: string;
	address: string;
	href: string;
}

export class RoomsProcessor {
	private static readonly GEOLOCATION_URL = "http://cs310.students.cs.ubc.ca:11316/api/v1/project_team";
	private static readonly TEAM_NUMBER = "033";

	public async processRoomsDataset(content: string): Promise<Room[]> {
		const buffer = this.decodeBase64(content);
		const zip = await this.getZip(buffer);
		const buildings = await this.parseIndexFile(zip);

		if (buildings.length === 0) {
			throw new InsightError("No valid buildings found");
		}

		const roomPromises = buildings.map(async (building) => this.processBuildingFile(zip, building));
		const roomArrays = await Promise.all(roomPromises);

		const allRooms: Room[] = roomArrays.flat();

		if (allRooms.length === 0) {
			throw new InsightError("No valid rooms found in dataset");
		}

		return allRooms;
	}

	private decodeBase64(content: string): Buffer {
		try {
			return Buffer.from(content, "base64");
		} catch {
			throw new InsightError("Invalid Base64 content");
		}
	}

	private async getZip(buffer: Buffer): Promise<JSZip> {
		try {
			return await JSZip.loadAsync(buffer);
		} catch {
			throw new InsightError("Invalid zip file");
		}
	}

	private async parseIndexFile(zip: JSZip): Promise<BuildingInfo[]> {
		const indexFile = zip.file("index.htm");

		if (!indexFile) {
			throw new InsightError("index.htm not found in zip");
		}

		const htmlContent = await indexFile.async("string");
		const document = parse5.parse(htmlContent);

		const buildings: BuildingInfo[] = [];

		const buildingRows = this.findBuildingRows(document);

		for (const row of buildingRows) {
			const building = this.extractBuildingInfo(row);
			if (building) {
				buildings.push(building);
			}
		}

		return buildings;
	}

	private findBuildingRows(document: any): any[] {
		// Find table cells named "views-field-title"
		const cells = this.findElementsByClassName(document, "views-field-title");
		const buildingRows: any[] = [];
		for (const cell of cells) {
			const buildingRow = this.getParentNode(cell, "tr");
			if (buildingRow && !buildingRows.includes(buildingRow)) {
				buildingRows.push(buildingRow);
			}
		}

		return buildingRows;
	}

	private extractBuildingInfo(row: any): BuildingInfo | null {
		try {
			const titleCell = this.findChildByClassName(row, "views-field-title");
			const addressCell = this.findChildByClassName(row, "views-field-field-building-address");

			const codeCell = this.findChildByClassName(row, "views-field-field-building-code");

			if (!titleCell || !addressCell) {
				return null;
			}

			const link = this.findElementByTagName(titleCell, "a");
			if (!link) {
				return null;
			}

			const fullname = this.getTextContent(link).trim();
			const href = this.getAttributeValue(link, "href");

			if (!href || !fullname) {
				return null;
			}

			// Get shortname from code cell
			const shortname = codeCell ? this.getTextContent(codeCell).trim() : "";

			// Get address
			const address = this.getTextContent(addressCell).trim();
			if (!address) {
				return null;
			}

			return {
				fullname,
				shortname,
				address,
				href: href.replace("./", ""),
			};
		} catch (_error) {
			return null;
		}
	}

	private async processBuildingFile(zip: JSZip, building: BuildingInfo): Promise<Room[]> {
		// Get building file
		const buildingFile = zip.file(building.href);

		if (!buildingFile) {
			return [];
		}

		const buildingFileHTML = await buildingFile.async("string");
		const buildingDocument = parse5.parse(buildingFileHTML);

		const geolocation = await this.fetchGeolocation(building.address);

		// If geolocation fails we return an empty array
		if (!geolocation) {
			return [];
		}

		const roomRows = this.getRoomRows(buildingDocument);
		const rooms: Room[] = [];

		for (const roomRow of roomRows) {
			const room = this.extractRoomInfo(roomRow, building, geolocation.lat, geolocation.lon);
			if (room) {
				rooms.push(room);
			}
		}

		return rooms;
	}

	private extractRoomInfo(row: any, building: BuildingInfo, lat: number, lon: number): Room | null {
		try {
			// Find cells
			const numberCell = this.findChildByClassName(row, "views-field-field-room-number");
			const capacityCell = this.findChildByClassName(row, "views-field-field-room-capacity");
			const furnitureCell = this.findChildByClassName(row, "views-field-field-room-furniture");
			const typeCell = this.findChildByClassName(row, "views-field-field-room-type");

			if (!numberCell) {
				return null;
			}

			const number = this.getTextContent(numberCell).trim();
			const seats = capacityCell ? Number(this.getTextContent(capacityCell).trim()) : 0;
			const furniture = furnitureCell ? this.getTextContent(furnitureCell).trim() : "";
			const type = typeCell ? this.getTextContent(typeCell).trim() : "";

			// Extract href from link in number cell
			const link = this.findElementByTagName(numberCell, "a");
			const href = link ? this.getAttributeValue(link, "href") : "";

			const name = `${building.shortname}_${number}`;

			return {
				fullname: building.fullname,
				shortname: building.shortname,
				number,
				name,
				address: building.address,
				lat,
				lon,
				seats,
				type,
				furniture,
				href,
			};
		} catch (_error) {
			return null;
		}
	}

	private getRoomRows(buildingDocument: any): any[] {
		const roomCells = this.findElementsByClassName(buildingDocument, "views-field-field-room-number");

		const rows: any[] = [];

		for (const cell of roomCells) {
			if (cell.nodeName !== "td") {
				continue;
			}
			const row = this.getParentNode(cell, "tr");
			if (row && !rows.includes(row)) {
				rows.push(row);
			}
		}

		return rows;
	}

	private async fetchGeolocation(address: string): Promise<{ lat: number; lon: number } | null> {
		// Encode address for web service request
		const encodedAddress = encodeURIComponent(address);
		const url = `${RoomsProcessor.GEOLOCATION_URL}${RoomsProcessor.TEAM_NUMBER}/${encodedAddress}`;

		return new Promise((resolve) => {
			http
				.get(url, (res: any) => {
					let data = "";

					res.on("data", (chunk: any) => {
						data += chunk;
					});

					res.on("end", () => {
						try {
							const response = JSON.parse(data);
							if (response.lat && response.lon) {
								resolve({ lat: response.lat, lon: response.lon });
							} else {
								resolve(null);
							}
						} catch (_error) {
							resolve(null);
						}
					});
				})
				.on("error", () => {
					resolve(null);
				});
		});
	}

	// =============== HELPER METHODS ===============

	// Helper Function to find elements by class name
	private findElementsByClassName(node: any, className: string): any[] {
		const results: any[] = [];

		// Checking if this Node has the class name we're looking for
		if (node.attrs) {
			const classAttr = node.attrs.find((attr: any) => attr.name === "class");
			if (classAttr?.value.includes(className)) {
				results.push(node);
			}
		}

		// Recursively checks all of it's child nodes
		if (node.childNodes) {
			for (const child of node.childNodes) {
				results.push(...this.findElementsByClassName(child, className));
			}
		}

		return results;
	}

	// Finding parent node of a cell (used to find rows that we're interested in)
	private getParentNode(node: any, tagName: string): any {
		let current = node.parentNode;

		while (current) {
			if (current.nodeName === tagName) {
				return current;
			}
			current = current.parentNode;
		}
		return null;
	}

	// Finding child of a node by class name
	private findChildByClassName(node: any, className: string): any | null {
		if (!node.childNodes) {
			return null;
		}

		for (const child of node.childNodes) {
			if (child.attrs) {
				const classAttr = child.attrs.find((attr: any) => attr.name === "class");
				if (classAttr?.value.includes(className)) {
					return child;
				}
			}

			// Recursively search
			const found = this.findChildByClassName(child, className);
			if (found) {
				return found;
			}
		}

		return null;
	}

	// Finding element by tag name
	private findElementByTagName(node: any, tagName: string): any | null {
		if (node.nodeName === tagName) {
			return node;
		}

		if (node.childNodes) {
			for (const child of node.childNodes) {
				const found = this.findElementByTagName(child, tagName);
				if (found) {
					return found;
				}
			}
		}

		return null;
	}

	// Getting text from Node
	private getTextContent(node: any): string {
		if (node.nodeName === "#text") {
			return node.value || "";
		}

		let text = "";
		if (node.childNodes) {
			for (const child of node.childNodes) {
				text += this.getTextContent(child);
			}
		}
		return text;
	}

	// Get value of an attribute
	private getAttributeValue(node: any, attrName: string): string {
		if (!node.attrs) {
			return "";
		}

		const attr = node.attrs.find((a: any) => a.name === attrName);
		return attr ? attr.value : "";
	}
}
