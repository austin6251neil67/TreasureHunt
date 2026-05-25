// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TreasureHunt {
    struct Treasure {
        address hider;
        bytes32 answerHash;
        string hint;
        uint256 reward;
        address finder;
        bool found;
        uint256 createdAt;
    }

    Treasure[] public treasures;
    mapping(address => uint256[]) private myHidden;

    function hide(bytes32 answerHash, string calldata hint) external payable returns (uint256) {
        require(msg.value > 0, "Reward required");
        uint256 id = treasures.length;
        treasures.push(Treasure(msg.sender, answerHash, hint, msg.value, address(0), false, block.timestamp));
        myHidden[msg.sender].push(id);
        return id;
    }

    function claim(uint256 id, string calldata answer) external {
        Treasure storage t = treasures[id];
        require(!t.found, "Already found");
        require(keccak256(abi.encodePacked(answer)) == t.answerHash, "Wrong answer");
        t.found = true;
        t.finder = msg.sender;
        payable(msg.sender).transfer(t.reward);
    }

    function getTreasure(uint256 id) external view returns (address, string memory, uint256, address, bool, uint256) {
        Treasure storage t = treasures[id];
        return (t.hider, t.hint, t.reward, t.finder, t.found, t.createdAt);
    }

    function getRecent(uint256 count) external view returns (uint256[] memory ids) {
        uint256 total = treasures.length;
        uint256 n = count > total ? total : count;
        ids = new uint256[](n);
        for (uint256 i = 0; i < n; i++) ids[i] = total - 1 - i;
    }

    function totalTreasures() external view returns (uint256) { return treasures.length; }
}
