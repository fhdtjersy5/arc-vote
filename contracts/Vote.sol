// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Vote {
    struct Poll {
        address creator;
        string question;
        uint256 yes;
        uint256 no;
        uint256 endsAt;
        bool active;
    }

    Poll[] public polls;
    mapping(uint256 => mapping(address => bool)) public voted;

    event PollCreated(address indexed creator, uint256 indexed id, string question, uint256 endsAt);
    event Voted(address indexed voter, uint256 indexed id, bool choice);

    function createPoll(string calldata question, uint256 durationSeconds) external {
        require(bytes(question).length > 0 && bytes(question).length <= 200, "1-200 chars");
        require(durationSeconds >= 60 && durationSeconds <= 30 days, "60s-30d");
        polls.push(Poll(msg.sender, question, 0, 0, block.timestamp + durationSeconds, true));
        emit PollCreated(msg.sender, polls.length - 1, question, block.timestamp + durationSeconds);
    }

    function vote(uint256 id, bool choice) external {
        require(id < polls.length, "Invalid");
        require(block.timestamp < polls[id].endsAt, "Poll ended");
        require(!voted[id][msg.sender], "Already voted");
        voted[id][msg.sender] = true;
        if (choice) polls[id].yes += 1;
        else polls[id].no += 1;
        emit Voted(msg.sender, id, choice);
    }

    function getPolls(uint256 from, uint256 count) external view returns (Poll[] memory) {
        uint256 total = polls.length;
        if (from >= total) return new Poll[](0);
        uint256 end = from + count > total ? total : from + count;
        Poll[] memory result = new Poll[](end - from);
        for (uint256 i = from; i < end; i++) result[i - from] = polls[i];
        return result;
    }

    function totalPolls() external view returns (uint256) { return polls.length; }
}
